const db = require('../config/db');
const { roundOneDecimal } = require('../utils/slots');

const SLOT_LABELS = {
  morning: 'before breakfast',
  after_breakfast: 'after breakfast',
  after_lunch: 'after lunch',
  after_dinner: 'after dinner',
};

function avgOf(values) {
  if (!values.length) return null;
  return roundOneDecimal(values.reduce((a, b) => a + b, 0) / values.length);
}

function slotAverages(rows) {
  const bySlot = {};
  for (const r of rows) {
    if (!bySlot[r.time_slot]) bySlot[r.time_slot] = [];
    bySlot[r.time_slot].push(r.value);
  }
  const result = {};
  for (const [slot, values] of Object.entries(bySlot)) {
    result[slot] = avgOf(values);
  }
  return result;
}

function highestMealSlot(slotAvgs) {
  const mealSlots = ['after_breakfast', 'after_lunch', 'after_dinner'];
  let best = null;
  for (const slot of mealSlots) {
    if (slotAvgs[slot] == null) continue;
    if (!best || slotAvgs[slot] > best.avg) {
      best = { slot, avg: slotAvgs[slot], label: SLOT_LABELS[slot] };
    }
  }
  return best;
}

function buildDietTips({ inRangePct, highCount, lowCount, morningAvg, peakMeal, targetHigh }) {
  const tips = [];

  tips.push({
    id: 'plate',
    title: 'Eat a simple balanced plate',
    detail:
      'Think of your plate in 3 parts: lots of vegetables, some protein (dal, eggs, paneer, chicken), and a smaller portion of rice or roti.',
    example: 'Example lunch: 1 bowl sabzi + 1 bowl dal + 1–2 rotis (or half a plate rice).',
  });

  if (highCount > 0 || inRangePct < 70) {
    tips.push({
      id: 'sugar',
      title: 'Cut sweet drinks and snacks',
      detail:
        'Cold drinks, sweet tea, biscuits, and sweets push sugar up fast. Choose water, buttermilk (chaas), or unsweetened tea.',
      example: 'Instead of sweet tea + biscuits, try plain tea with an egg or a handful of nuts.',
    });
  }

  if (peakMeal?.slot === 'after_breakfast' && peakMeal.avg > targetHigh) {
    tips.push({
      id: 'breakfast',
      title: 'Make breakfast gentler on sugar',
      detail:
        'Your sugar often rises after breakfast. Prefer oats, eggs, vegetable upma, or poha with veggies — not fried snacks or sweet breakfasts.',
      example: 'Try: vegetable omelette + 1 toast, or oats with less sugar.',
    });
  } else if (peakMeal?.slot === 'after_lunch' && peakMeal.avg > targetHigh) {
    tips.push({
      id: 'lunch',
      title: 'Keep lunch lighter',
      detail:
        'Sugar often rises after lunch. Put more sabzi/salad on the plate and a little less rice. Walk 10 minutes after eating.',
      example: 'Fill half the plate with vegetables first, then add rice or roti.',
    });
  } else if (peakMeal?.slot === 'after_dinner' && peakMeal.avg > targetHigh) {
    tips.push({
      id: 'dinner',
      title: 'Keep dinner early and light',
      detail:
        'Evening sugar runs high for you. Eat dinner earlier when you can, eat a bit less, and skip late-night sweets.',
      example: 'Soup + roti + sabzi, then a short walk — better than a heavy late meal.',
    });
  }

  if (morningAvg != null && morningAvg > targetHigh) {
    tips.push({
      id: 'fasting-diet',
      title: 'Help morning sugar stay calmer',
      detail:
        'Morning sugar (before food) can stay high after a heavy or late dinner. Eat earlier at night and walk a little after dinner.',
      example: 'Finish dinner by 8–8:30 pm when you can. Avoid late biscuits or sweets.',
    });
  }

  if (lowCount > 0) {
    tips.push({
      id: 'lows-diet',
      title: 'If sugar feels too low',
      detail:
        'Do not skip meals. If you feel shaky, dizzy, or very hungry, take a quick sweet drink or fruit, then eat a small normal snack.',
      example: 'Quick help: half a glass of juice, then toast with peanut butter or a small bowl of curd.',
    });
  }

  if (inRangePct >= 70 && highCount === 0) {
    tips.push({
      id: 'keep-going',
      title: 'You are doing well — keep it up',
      detail:
        'Your readings look mostly steady. Keep regular meal times, vegetables every day, and water through the day.',
      example: 'Same meal times each day help your body stay balanced.',
    });
  }

  tips.push({
    id: 'walk',
    title: 'A short walk after meals helps',
    detail:
      'Even 10–15 minutes of easy walking after lunch or dinner can bring sugar down gently.',
    example: 'Walk indoors or around the house if you cannot go outside.',
  });

  return tips.slice(0, 4);
}

async function buildInsights(userId) {
  const [userResult, readingsResult] = await Promise.all([
    db.query(`SELECT name, target_low, target_high FROM users WHERE id = $1`, [userId]),
    db.query(
      `SELECT reading_date, time_slot, value
       FROM readings
       WHERE user_id = $1
       ORDER BY reading_date DESC, time_slot DESC
       LIMIT 60`,
      [userId]
    ),
  ]);

  const user = userResult.rows[0];
  const rows = readingsResult.rows.slice().reverse();

  if (rows.length === 0) {
    return {
      generatedAt: new Date().toISOString(),
      headline: 'We need a few readings first',
      summary: 'Add your sugar values so we can explain them in simple words and suggest food tips.',
      insights: [
        {
          id: 'start',
          level: 'info',
          title: 'Start with today’s reading',
          simple: 'Kenpath learns from the numbers you enter.',
          detail: 'Add morning and after-meal readings for a few days.',
          tip: 'Begin with a balanced plate: vegetables + protein + a little rice or roti.',
        },
      ],
      dietTips: buildDietTips({
        inRangePct: 100,
        highCount: 0,
        lowCount: 0,
        morningAvg: null,
        peakMeal: null,
        targetHigh: user?.target_high ?? 140,
      }).slice(0, 2),
    };
  }

  const values = rows.map((r) => r.value);
  const avg = avgOf(values);
  const high = Math.max(...values);
  const low = Math.min(...values);
  const targetLow = user.target_low;
  const targetHigh = user.target_high;

  const inRange = values.filter((v) => v >= targetLow && v <= targetHigh).length;
  const inRangePct = Math.round((inRange / values.length) * 100);
  const highCount = values.filter((v) => v > targetHigh).length;
  const lowCount = values.filter((v) => v < targetLow).length;

  const slotAvgs = slotAverages(rows);
  const morningAvg = slotAvgs.morning ?? null;
  const peakMeal = highestMealSlot(slotAvgs);
  const uniqueDays = new Set(rows.map((r) => String(r.reading_date).slice(0, 10))).size;

  const insights = [];

  if (inRangePct >= 70) {
    insights.push({
      id: 'range',
      level: 'good',
      title: 'Good news — your sugar is mostly okay',
      simple: `${inRangePct}% of your recent readings stayed in the safe zone (${targetLow}–${targetHigh}).`,
      detail: `Your average is about ${avg}. That is a helpful sign.`,
      tip: 'Keep eating at regular times and include vegetables every day.',
    });
  } else if (inRangePct >= 40) {
    insights.push({
      id: 'range',
      level: 'warn',
      title: 'Your sugar goes up and down',
      simple: `Only ${inRangePct}% of readings were in the safe zone (${targetLow}–${targetHigh}).`,
      detail: `Average right now is about ${avg}. Food changes can help bring more readings into the safe zone.`,
      tip: 'Drink fewer sweet drinks, eat more vegetables, and walk a little after meals.',
    });
  } else {
    insights.push({
      id: 'range',
      level: 'alert',
      title: 'Many readings are outside the safe zone',
      simple: `Only ${inRangePct}% of readings were between ${targetLow} and ${targetHigh}.`,
      detail: `Average is about ${avg}. Please show these numbers to your doctor. Use the food tips below every day.`,
      tip: 'Eat smaller portions of rice/roti, add more sabzi and dal, and keep meal times steady.',
    });
  }

  if (highCount > 0) {
    insights.push({
      id: 'highs',
      level: highCount >= 3 ? 'alert' : 'warn',
      title:
        highCount === 1
          ? 'One reading was higher than your goal'
          : `${highCount} readings were higher than your goal`,
      simple: `Above ${targetHigh} means high for you. Your highest was ${high}.`,
      detail: peakMeal
        ? `It often goes higher ${peakMeal.label} (around ${peakMeal.avg} on average).`
        : 'High numbers often come after a big or sweet meal.',
      tip:
        peakMeal?.slot === 'after_breakfast'
          ? 'At breakfast, choose eggs, oats, or vegetable upma instead of sweet tea and biscuits.'
          : peakMeal?.slot === 'after_dinner'
            ? 'Keep dinner lighter and earlier. Skip late sweets.'
            : 'After eating, walk 10 minutes and add dal, curd, or salad with your meal.',
    });
  }

  if (lowCount > 0) {
    insights.push({
      id: 'lows',
      level: 'alert',
      title: lowCount === 1 ? 'One reading was too low' : `${lowCount} readings were too low`,
      simple: `Below ${targetLow} can make you feel weak or shaky. Lowest was ${low}.`,
      detail: 'Tell your doctor if lows keep happening. Note what you ate before them.',
      tip: 'Do not skip meals. If you feel low, take a quick sweet drink or fruit, then a small snack.',
    });
  }

  if (morningAvg != null) {
    if (morningAvg > targetHigh) {
      insights.push({
        id: 'fasting',
        level: 'warn',
        title: 'Morning sugar (before food) is a bit high',
        simple: `Before breakfast, your average is ${morningAvg}. Goal is under ${targetHigh}.`,
        detail: 'Late or heavy dinners often make morning sugar higher.',
        tip: 'Eat dinner earlier and lighter. Take a short walk after dinner.',
      });
    } else {
      insights.push({
        id: 'fasting',
        level: 'good',
        title: 'Morning sugar looks steady',
        simple: `Before breakfast, your average is ${morningAvg} — that is in a good range.`,
        detail: 'Keep checking mornings so your doctor can see the trend.',
        tip: 'Continue a light evening meal and avoid late-night snacks.',
      });
    }
  }

  if (uniqueDays < 5) {
    insights.push({
      id: 'consistency',
      level: 'info',
      title: 'Add a few more days of readings',
      simple: `We only have readings from ${uniqueDays} day${uniqueDays === 1 ? '' : 's'} so far.`,
      detail: 'More days = clearer tips for you and clearer advice from your doctor.',
      tip: 'Try to log morning + after meals most days this week.',
    });
  }

  const dietTips = buildDietTips({
    inRangePct,
    highCount,
    lowCount,
    morningAvg,
    peakMeal,
    targetHigh,
  });

  let headline;
  if (inRangePct >= 70) headline = 'Your sugar looks mostly balanced';
  else if (inRangePct >= 40) headline = 'Your sugar needs a little more balance';
  else headline = 'Your sugar needs closer care — talk to your doctor';

  return {
    generatedAt: new Date().toISOString(),
    headline,
    summary: `${headline}. Average about ${avg} · ${inRangePct}% in your safe zone (${targetLow}–${targetHigh}).`,
    plainSummary: headline,
    stats: {
      average: avg,
      highest: high,
      lowest: low,
      inRangePercent: inRangePct,
      sampleSize: rows.length,
      targetLow,
      targetHigh,
    },
    insights,
    dietTips,
  };
}

module.exports = { buildInsights };
