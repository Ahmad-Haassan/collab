import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ExpenseForm } from '@/components/expenses/ExpenseForm';
import { createSeedDatabase } from '@/api/mock/seedData';

describe('ExpenseForm', () => {
  const seed = createSeedDatabase();
  const uniGroup = seed.groups[0];

  it('submits an equal split expense with exact integer minor units', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn().mockResolvedValue(undefined);

    render(
      <ExpenseForm
        groups={[uniGroup]}
        fixedGroupId={uniGroup.id}
        defaultPayerId="u-abdullah"
        onSubmit={onSubmit}
      />,
    );

    await user.type(screen.getByLabelText(/title/i), 'Chai & Parathas');
    await user.type(screen.getByLabelText(/amount/i), '1200');
    await user.click(screen.getByRole('button', { name: /add expense/i }));

    expect(onSubmit).toHaveBeenCalledTimes(1);
    const payload = onSubmit.mock.calls[0][0];
    expect(payload.amountMinor).toBe(120_000);
    expect(payload.splitType).toBe('EQUAL');
    expect(payload.splits).toHaveLength(4);
    expect(payload.splits.reduce((s: number, x: { amountMinor: number }) => s + x.amountMinor, 0)).toBe(120_000);
  });

  it('blocks unbalanced exact splits and shows an accessible alert', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn().mockResolvedValue(undefined);

    render(
      <ExpenseForm
        groups={[uniGroup]}
        fixedGroupId={uniGroup.id}
        defaultPayerId="u-abdullah"
        onSubmit={onSubmit}
      />,
    );

    await user.type(screen.getByLabelText(/title/i), 'Road Toll');
    await user.type(screen.getByLabelText(/amount/i), '1000');
    await user.click(screen.getByRole('radio', { name: /exact amount/i }));
    await user.type(screen.getByLabelText(/exact amount for abdullah/i), '400');
    await user.click(screen.getByRole('button', { name: /add expense/i }));

    expect(onSubmit).not.toHaveBeenCalled();
    expect(screen.getByRole('alert')).toHaveTextContent(/exact split amounts must equal/i);
  });
});
