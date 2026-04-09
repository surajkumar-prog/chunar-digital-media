import { useAuth } from '../context/AuthContext';
import { Wallet } from 'lucide-react';

export function Payment() {
  const { user } = useAuth();

  return (
    <div className="max-w-3xl mx-auto">
      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 overflow-hidden">
        <div className="p-6 border-b border-gray-200 dark:border-gray-700">
          <h2 className="text-lg font-bold text-gray-900 dark:text-white flex items-center">
            <Wallet className="mr-2 text-indigo-600 dark:text-indigo-400" /> Wallet & Payments
          </h2>
        </div>
        <div className="p-8 text-center">
          <p className="text-gray-500 dark:text-gray-400 mb-4">Your current available balance is</p>
          <div className="text-5xl font-bold text-indigo-600 dark:text-indigo-400 mb-8">
            ₹{user?.amount?.toFixed(2) || '0.00'}
          </div>
          <p className="text-sm text-gray-500 dark:text-gray-400 max-w-md mx-auto">
            To request a withdrawal or update payment details, please contact the administration via WhatsApp or Email.
          </p>
        </div>
      </div>
    </div>
  );
}
