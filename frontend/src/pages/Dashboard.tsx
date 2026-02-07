import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Mail, Send, Clock } from 'lucide-react';
import { emailApi } from '../lib/api';
import Header from '../components/Header';
import ComposeModal from '../components/ComposeModal';
import ScheduledEmails from '../components/ScheduledEmails';
import SentEmails from '../components/SentEmails';

type Tab = 'scheduled' | 'sent';

export default function Dashboard() {
  const [activeTab, setActiveTab] = useState<Tab>('scheduled');
  const [isComposeOpen, setIsComposeOpen] = useState(false);

  const { data: scheduledEmails, isLoading: loadingScheduled, refetch: refetchScheduled } = useQuery({
    queryKey: ['scheduled-emails'],
    queryFn: async () => {
      const res = await emailApi.getScheduled();
      return res.data;
    },
    refetchInterval: 5000,
  });

  const { data: sentEmails, isLoading: loadingSent, refetch: refetchSent } = useQuery({
    queryKey: ['sent-emails'],
    queryFn: async () => {
      const res = await emailApi.getSent();
      return res.data;
    },
    refetchInterval: 5000,
  });

  const handleComposeSuccess = () => {
    refetchScheduled();
    setIsComposeOpen(false);
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <Header />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8 flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Email Scheduler</h1>
            <p className="text-gray-600 mt-1">Manage your scheduled and sent emails</p>
          </div>
          <button
            onClick={() => setIsComposeOpen(true)}
            className="bg-primary text-white px-6 py-3 rounded-lg hover:bg-indigo-700 transition flex items-center gap-2 font-semibold"
          >
            <Mail className="w-5 h-5" />
            Compose New Email
          </button>
        </div>

        <div className="bg-white rounded-lg shadow">
          <div className="border-b border-gray-200">
            <nav className="flex -mb-px">
              <button
                onClick={() => setActiveTab('scheduled')}
                className={`px-6 py-4 text-sm font-medium border-b-2 transition flex items-center gap-2 ${activeTab === 'scheduled'
                    ? 'border-primary text-primary'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                  }`}
              >
                <Clock className="w-4 h-4" />
                Scheduled Emails
                {scheduledEmails && (
                  <span className="ml-2 bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full text-xs">
                    {scheduledEmails.length}
                  </span>
                )}
              </button>
              <button
                onClick={() => setActiveTab('sent')}
                className={`px-6 py-4 text-sm font-medium border-b-2 transition flex items-center gap-2 ${activeTab === 'sent'
                    ? 'border-primary text-primary'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                  }`}
              >
                <Send className="w-4 h-4" />
                Sent Emails
                {sentEmails && (
                  <span className="ml-2 bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full text-xs">
                    {sentEmails.length}
                  </span>
                )}
              </button>
            </nav>
          </div>

          <div className="p-6">
            {activeTab === 'scheduled' && (
              <ScheduledEmails emails={scheduledEmails} loading={loadingScheduled} />
            )}
            {activeTab === 'sent' && (
              <SentEmails emails={sentEmails} loading={loadingSent} />
            )}
          </div>
        </div>
      </main>

      {isComposeOpen && (
        <ComposeModal onClose={() => setIsComposeOpen(false)} onSuccess={handleComposeSuccess} />
      )}
    </div>
  );
}
