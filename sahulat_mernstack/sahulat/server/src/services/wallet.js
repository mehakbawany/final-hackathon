import User from '../models/User.js';
import WalletTx from '../models/WalletTx.js';

export async function credit(userId, amount, reason, { booking, note } = {}) {
  const user = await User.findByIdAndUpdate(userId, { $inc: { walletBalance: amount } }, { new: true });
  await WalletTx.create({ user: userId, type: 'credit', amount, reason, booking, note, balanceAfter: user.walletBalance });
  return user;
}

/** Atomic debit: the balance check and the decrement are a single DB operation (no overdraft, no race). */
export async function debit(userId, amount, reason, { booking, note } = {}) {
  const user = await User.findOneAndUpdate({ _id: userId, walletBalance: { $gte: amount } }, { $inc: { walletBalance: -amount } }, { new: true });
  if (!user) return null;
  await WalletTx.create({ user: userId, type: 'debit', amount, reason, booking, note, balanceAfter: user.walletBalance });
  return user;
}
