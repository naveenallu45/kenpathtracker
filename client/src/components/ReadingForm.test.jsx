import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, test, vi } from 'vitest';
import ReadingForm from './ReadingForm';

describe('ReadingForm', () => {
  test('shows error when value is empty', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    render(<ReadingForm onSubmit={onSubmit} />);

    const valueInput = screen.getByLabelText(/value/i);
    await user.clear(valueInput);
    await user.click(screen.getByRole('button', { name: /save reading/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Please enter a glucose value.'
    );
    expect(onSubmit).not.toHaveBeenCalled();
  });

  test('shows error when value is out of range', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    render(<ReadingForm onSubmit={onSubmit} />);

    await user.clear(screen.getByLabelText(/value/i));
    await user.type(screen.getByLabelText(/value/i), '25');
    await user.click(screen.getByRole('button', { name: /save reading/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Value must be between 40 and 600 mg/dl.'
    );
    expect(onSubmit).not.toHaveBeenCalled();
  });

  test('submits a valid reading', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    render(<ReadingForm onSubmit={onSubmit} />);

    await user.clear(screen.getByLabelText(/value/i));
    await user.type(screen.getByLabelText(/value/i), '120');
    await user.selectOptions(screen.getByLabelText(/time slot/i), 'after_lunch');
    await user.click(screen.getByRole('button', { name: /save reading/i }));

    expect(onSubmit).toHaveBeenCalledWith(
      expect.objectContaining({
        timeSlot: 'after_lunch',
        value: 120,
      })
    );
  });
});
