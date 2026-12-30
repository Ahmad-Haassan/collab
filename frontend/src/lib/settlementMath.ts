import type { CurrencyCode, DebtEdge, Expense, GroupMember, Settlement } from '@/types/domain';

/**
 * Computes net balance per member in integer minor units.
 * Positive => member is owed money.
 * Negative => member owes money.
 */
export function computeNetBalances(
  expenses: Expense[],
  settlements: Settlement[],
  members: GroupMember[],
): Record<string, number> {
  const balances: Record<string, number> = {};
  for (const member of members) {
    balances[member.userId] = 0;
  }

  for (const expense of expenses) {
    balances[expense.paidByUserId] = (balances[expense.paidByUserId] ?? 0) + expense.amountMinor;
    for (const split of expense.splits) {
      balances[split.userId] = (balances[split.userId] ?? 0) - split.amountMinor;
    }
  }

  for (const settlement of settlements) {
    // When fromUser pays toUser, fromUser's debt shrinks (+amount) and toUser's credit shrinks (-amount).
    balances[settlement.fromUserId] = (balances[settlement.fromUserId] ?? 0) + settlement.amountMinor;
    balances[settlement.toUserId] = (balances[settlement.toUserId] ?? 0) - settlement.amountMinor;
  }

  return balances;
}

/**
 * Greedy minimum-transfer settlement simplification.
 * Matches largest debtor with largest creditor until all balances reach zero.
 */
export function simplifyDebts(
  netBalances: Record<string, number>,
  usersById: Record<string, string>,
  currency: CurrencyCode,
  groupMeta?: { id: string; name: string },
): DebtEdge[] {
  const debtors: Array<{ userId: string; amount: number }> = [];
  const creditors: Array<{ userId: string; amount: number }> = [];

  for (const [userId, net] of Object.entries(netBalances)) {
    if (net < 0) {
      debtors.push({ userId, amount: Math.abs(net) });
    } else if (net > 0) {
      creditors.push({ userId, amount: net });
    }
  }

  debtors.sort((a, b) => b.amount - a.amount);
  creditors.sort((a, b) => b.amount - a.amount);

  const edges: DebtEdge[] = [];
  let i = 0;
  let j = 0;

  while (i < debtors.length && j < creditors.length) {
    const debtor = debtors[i];
    const creditor = creditors[j];
    const transfer = Math.min(debtor.amount, creditor.amount);

    if (transfer > 0) {
      edges.push({
        groupId: groupMeta?.id,
        groupName: groupMeta?.name,
        fromUserId: debtor.userId,
        fromUserName: usersById[debtor.userId] ?? 'Unknown',
        toUserId: creditor.userId,
        toUserName: usersById[creditor.userId] ?? 'Unknown',
        amountMinor: transfer,
        currency,
      });
    }

    debtor.amount -= transfer;
    creditor.amount -= transfer;

    if (debtor.amount === 0) i += 1;
    if (creditor.amount === 0) j += 1;
  }

  return edges;
}
