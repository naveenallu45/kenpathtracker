const db = require('../config/db');
const { buildInsights } = require('./insightsService');
const { buildAnalytics } = require('./analyticsService');
const { todayISO } = require('../utils/slots');

async function loadContext(userId) {
  const [user, todayReadings, care, insights, analytics] = await Promise.all([
    db.query(`SELECT name, target_low, target_high FROM users WHERE id = $1`, [userId]),
    db.query(
      `SELECT time_slot, value, note FROM readings
       WHERE user_id = $1 AND reading_date = $2
       ORDER BY time_slot`,
      [userId, todayISO()]
    ),
    db.query(
      `SELECT medicines, diet, lifestyle, notes, updated_at
       FROM care_plans WHERE patient_id = $1
       ORDER BY updated_at DESC LIMIT 1`,
      [userId]
    ),
    buildInsights(userId),
    buildAnalytics(userId),
  ]);

  return {
    name: user.rows[0]?.name?.split(' ')[0] || 'there',
    targetLow: user.rows[0]?.target_low,
    targetHigh: user.rows[0]?.target_high,
    todayReadings: todayReadings.rows,
    carePlan: care.rows[0] || null,
    insights,
    analytics,
  };
}

function replyFromContext(message, ctx) {
  const q = message.toLowerCase();
  const { name, targetLow, targetHigh, todayReadings, carePlan, insights, analytics } = ctx;
  const o = analytics.overview;

  if (/hello|hi\b|hey|namaste/.test(q)) {
    return `Hi ${name}. I’m Kenpath Coach. Ask me about your sugar pattern, diet, medicines, or what to tell your doctor.`;
  }

  if (/hba1c|a1c|average sugar|overall/.test(q)) {
    if (o.estimatedHba1c == null) {
      return 'I need more readings before estimating HbA1c. Log for a few more days and ask again.';
    }
    return `Based on your recent average of ${o.average} mg/dl, estimated HbA1c is about ${o.estimatedHba1c}%. This is an estimate from your Kenpath logs — your lab test is the official number. Time-in-range is ${o.inRangePercent}% (target ${targetLow}–${targetHigh}).`;
  }

  if (/time in range|in range|safe zone|tir/.test(q)) {
    return `${o.inRangePercent}% of your last-28-day readings were in your safe zone (${targetLow}–${targetHigh} mg/dl). Clinics often aim for about 70% or higher. Your Kenpath health score is ${o.healthScore}/100 (${o.healthLabel}).`;
  }

  if (/today|this morning|fasting today/.test(q)) {
    if (!todayReadings.length) {
      return 'No readings logged today yet. Add your morning reading when you can — that helps both you and your doctor.';
    }
    const lines = todayReadings
      .map((r) => `${r.time_slot.replace(/_/g, ' ')}: ${r.value} mg/dl${r.note ? ` (${r.note})` : ''}`)
      .join('; ');
    return `Today so far: ${lines}. Goal range is ${targetLow}–${targetHigh} mg/dl.`;
  }

  if (/diet|food|eat|meal|breakfast|lunch|dinner|plate/.test(q)) {
    const tip = insights.dietTips?.[0];
    const doctorDiet = carePlan?.diet?.trim();
    if (doctorDiet) {
      return `Your doctor’s diet plan comes first:\n${doctorDiet}\n\nExtra tip from your pattern: ${tip ? `${tip.title} — ${tip.detail}` : 'Keep half the plate vegetables and walk after meals.'}`;
    }
    return tip
      ? `${tip.title}: ${tip.detail}${tip.example ? `\nExample: ${tip.example}` : ''}`
      : 'Build a balanced plate: half vegetables, quarter protein, quarter roti/rice. Walk 10 minutes after meals.';
  }

  if (/medicine|tablet|medication|pill|dose/.test(q)) {
    if (carePlan?.medicines?.trim()) {
      return `From your doctor’s advice:\n${carePlan.medicines}\n\nYou can tick today’s medicine on the Analytics page. Don’t change doses without asking your doctor.`;
    }
    return 'Your doctor hasn’t shared a medicine plan in Kenpath yet. Keep taking medicines only as prescribed, and ask them to add guidance from the Patients screen.';
  }

  if (/low|hypo|shaky|dizzy/.test(q)) {
    return `If you feel low (below ${targetLow} mg/dl): take a quick sugar source (juice or glucose), wait 10–15 minutes, recheck, then eat a small snack. You had ${o.lowCount} low reading(s) in the last 28 days. Tell your doctor if lows keep happening.`;
  }

  if (/high|spike|above/.test(q)) {
    return `High for you means above ${targetHigh} mg/dl. You had ${o.highCount} high reading(s) recently. Common helps: smaller rice/roti portions, more vegetables/protein, and a 10–15 minute walk after eating. ${insights.insights?.find((i) => i.id === 'highs')?.tip || ''}`;
  }

  if (/doctor|visit|appointment|summary|what to say|clinic/.test(q)) {
    const points = analytics.visitSummary.doctorTalkingPoints.slice(0, 3).join('\n• ');
    return `For your next visit, open Analytics → Visit summary. Key talking points:\n• ${points}`;
  }

  if (/score|health score|how am i/.test(q)) {
    return `Your Kenpath health score is ${o.healthScore}/100 — ${o.healthLabel}. It blends time-in-range, logging consistency, and medicine check-ins. Focus on the weakest area first.`;
  }

  if (/walk|exercise|lifestyle|sleep/.test(q)) {
    if (carePlan?.lifestyle?.trim()) {
      return `Your doctor suggested:\n${carePlan.lifestyle}`;
    }
    return 'A 10–15 minute easy walk after lunch and dinner is one of the simplest ways to bring sugar down gently.';
  }

  // Default: use insight headline + coach nudge
  const headline = insights.headline || insights.plainSummary || 'Keep logging consistently.';
  return `${headline}\n\nYour recent average is ${o.average ?? '—'} mg/dl with ${o.inRangePercent}% in range. Try asking: “What should I eat?”, “How is my HbA1c?”, or “What do I tell my doctor?”`;
}

async function getHistory(userId) {
  const result = await db.query(
    `SELECT id, role, content, created_at
     FROM coach_messages
     WHERE user_id = $1
     ORDER BY created_at ASC
     LIMIT 40`,
    [userId]
  );
  return result.rows.map((r) => ({
    id: r.id,
    role: r.role,
    content: r.content,
    createdAt: r.created_at,
  }));
}

async function askCoach(userId, message) {
  const text = String(message || '').trim();
  if (!text) {
    const err = new Error('Please type a question for Kenpath Coach.');
    err.status = 400;
    throw err;
  }
  if (text.length > 500) {
    const err = new Error('Please keep questions under 500 characters.');
    err.status = 400;
    throw err;
  }

  await db.query(
    `INSERT INTO coach_messages (user_id, role, content) VALUES ($1, 'user', $2)`,
    [userId, text]
  );

  const ctx = await loadContext(userId);
  let answer = replyFromContext(text, ctx);

  // Optional OpenAI if key present
  if (process.env.OPENAI_API_KEY) {
    try {
      answer = await askOpenAI(text, ctx, answer);
    } catch (err) {
      console.warn('[coach] OpenAI fallback to local coach:', err.message);
    }
  }

  const saved = await db.query(
    `INSERT INTO coach_messages (user_id, role, content)
     VALUES ($1, 'assistant', $2)
     RETURNING id, role, content, created_at`,
    [userId, answer]
  );

  return {
    reply: {
      id: saved.rows[0].id,
      role: 'assistant',
      content: saved.rows[0].content,
      createdAt: saved.rows[0].created_at,
    },
    engine: process.env.OPENAI_API_KEY ? 'openai+local' : 'local',
  };
}

async function askOpenAI(message, ctx, fallback) {
  const system = `You are Kenpath Coach, a friendly diabetes companion for Indian patients.
Use only the patient context given. Be clear, short, and practical. Never invent lab results.
Always say you are not a replacement for a doctor. Prefer simple food examples (dal, roti, sabzi).
Patient context JSON: ${JSON.stringify({
    name: ctx.name,
    targets: { low: ctx.targetLow, high: ctx.targetHigh },
    overview: ctx.analytics.overview,
    carePlan: ctx.carePlan,
    insightHeadline: ctx.insights.headline,
    dietTip: ctx.insights.dietTips?.[0],
  })}`;

  const res = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: process.env.OPENAI_MODEL || 'gpt-4o-mini',
      temperature: 0.4,
      messages: [
        { role: 'system', content: system },
        { role: 'user', content: message },
      ],
    }),
  });

  if (!res.ok) {
    throw new Error(`OpenAI ${res.status}`);
  }
  const data = await res.json();
  return data.choices?.[0]?.message?.content?.trim() || fallback;
}

async function clearHistory(userId) {
  await db.query(`DELETE FROM coach_messages WHERE user_id = $1`, [userId]);
}

module.exports = { getHistory, askCoach, clearHistory };
