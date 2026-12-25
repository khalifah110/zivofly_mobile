// Ported from the website: src/pages/BillingTokensPage.tsx
import { Div, T, Btn, Input, Icon as ZIcon } from '@/components/web';
import { Select, Option, openLink } from '@/components/webExtra';
import React, { useState, useId, useMemo } from 'react';
import {
  Coins,
  Zap,
  PhoneCall,
  MessageSquare,
  Database,
  ArrowUpRight,
  ShieldCheck,
  RefreshCw,
  Clock,
  Sparkles,
  CreditCard,
  CheckCircle2,
  AlertTriangle,
  HelpCircle,
  ChevronRight,
  ExternalLink,
  Mic,
  Activity,
  Search,
  X,
  Lock,
  Send,
  FileText,
  Sliders,
  DollarSign,
  TrendingDown,
  TrendingUp,
  SlidersHorizontal,
  Calculator,
  ArrowRight,
  Check,
  Layers,
  LayoutGrid,
  Filter,
} from 'lucide-react-native';
import { toast } from 'sonner-native';

// ==========================================
// TYPES & PLATFORM ECONOMICS CONSTANTS
// ==========================================

export interface TokenPackage {
  id: string;
  name: string;
  tokens: number;
  bonusTokens: number;
  totalTokens: number;
  price: number;
  bonusPercent?: number;
  isPopular?: boolean;
  description: string;
  perTokenRate: string;
  highlights: string[];
  equivalentMetrics: {
    whatsappReplies: number;
    callMinutes: number;
  };
}
export interface ConsumptionRateItem {
  id: string;
  platform:
    | 'Instagram / Messenger'
    | 'WhatsApp Standard'
    | 'WhatsApp Premium'
    | 'Media Turn'
    | 'Live Voice Call'
    | 'CRM / Tools'
    | 'Knowledge Base RAG';
  action: string;
  tokens: number;
  costUsd: string;
  category: 'social' | 'whatsapp' | 'voice' | 'crm' | 'rag';
  icon: React.ElementType;
  iconBg: string;
  iconColor: string;
  includedFeatures: string;
  tooltipExplanation: string;
}
export interface LedgerTransaction {
  id: string;
  timestamp: string;
  channel: 'whatsapp' | 'voice' | 'instagram' | 'messenger' | 'crm' | 'rag' | 'topup';
  actionDescription: string;
  targetCustomer: string;
  tokens: number; // Negative for deductions, positive for top-up
  costUsd: string;
}
interface DailyBurnData {
  day: string;
  date: string;
  totalTokens: number;
  whatsappTokens: number;
  voiceTokens: number;
  socialTokens: number;
  toolTokens: number;
}

// 7-day visual burn data (initialized empty for new accounts)
const generateEmpty7Days = (): DailyBurnData[] => {
  const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const result: DailyBurnData[] = [];
  const now = new Date();
  for (let i = 6; i >= 0; i--) {
    const d = new Date(now);
    d.setDate(d.getDate() - i);
    result.push({
      day: days[d.getDay()],
      date: `${months[d.getMonth()]} ${d.getDate()}`,
      totalTokens: 0,
      whatsappTokens: 0,
      voiceTokens: 0,
      socialTokens: 0,
      toolTokens: 0,
    });
  }
  return result;
};
const DAILY_BURN_DATA: DailyBurnData[] = generateEmpty7Days();

// Pre-Packaged Bundles (Exact specs from platform brief)
const PREPACKAGED_BUNDLES: TokenPackage[] = [
  {
    id: 'starter',
    name: 'Starter',
    tokens: 20000,
    bonusTokens: 0,
    totalTokens: 20000,
    price: 20,
    description: 'Entry tier for early-stage channels, personal brands, and testing agent flows.',
    perTokenRate: '$1.00 / 1,000 Tokens',
    highlights: [
      '20,000 Zivofly Tokens',
      '~1,330 WhatsApp Standard replies',
      'Or ~100 live voice call minutes',
      'Instant Stripe activation with zero lock-in',
    ],
    equivalentMetrics: {
      whatsappReplies: 1330,
      callMinutes: 100,
    },
  },
  {
    id: 'growth',
    name: 'Growth',
    tokens: 50000,
    bonusTokens: 5000,
    totalTokens: 55000,
    price: 50,
    bonusPercent: 10,
    isPopular: true,
    description: 'Most popular tier. Designed for growing e-commerce stores and active daily customer support.',
    perTokenRate: '$0.91 / 1,000 Tokens',
    highlights: [
      '50,000 + 5,000 Free Bonus Tokens (+10%)',
      '~3,666 WhatsApp Standard replies',
      'Or ~275 live voice call minutes',
      'Cloned ElevenLabs voice note synthesis',
      'Priority routing on real-time webhooks',
    ],
    equivalentMetrics: {
      whatsappReplies: 3666,
      callMinutes: 275,
    },
  },
  {
    id: 'business_pro',
    name: 'Business Pro',
    tokens: 100000,
    bonusTokens: 20000,
    totalTokens: 120000,
    price: 100,
    bonusPercent: 20,
    description: 'Ideal for active inbound telephony lines, multi-agent operations, and automated pipeline sync.',
    perTokenRate: '$0.83 / 1,000 Tokens',
    highlights: [
      '100,000 + 20,000 Free Bonus Tokens (+20%)',
      '~8,000 WhatsApp Standard replies',
      'Or ~600 live voice call minutes',
      'Unlimited HubSpot, Salesforce, & Sheets sync',
      'Multi-agent concurrency lane enabled',
    ],
    equivalentMetrics: {
      whatsappReplies: 8000,
      callMinutes: 600,
    },
  },
  {
    id: 'enterprise_scale',
    name: 'Enterprise Scale',
    tokens: 250000,
    bonusTokens: 100000,
    totalTokens: 350000,
    price: 250,
    bonusPercent: 40,
    description: 'Maximum volume economy for 24/7 call centers, high-frequency RAG, and custom endpoints.',
    perTokenRate: '$0.71 / 1,000 Tokens',
    highlights: [
      '250,000 + 100,000 Free Bonus Tokens (+40%)',
      '~23,333 WhatsApp Standard replies',
      'Or ~1,750 live voice call minutes',
      'Dedicated vectorization throughput',
      'Priority enterprise SLA & tax invoices',
    ],
    equivalentMetrics: {
      whatsappReplies: 23333,
      callMinutes: 1750,
    },
  },
];

// Exact GPT-4o Engine Action Rates from prompt
const CONSUMPTION_RATES_DATA: ConsumptionRateItem[] = [
  {
    id: 'rate-1',
    platform: 'Instagram / Messenger',
    action: 'Instagram / Messenger Text Reply',
    tokens: 5,
    costUsd: '$0.005',
    category: 'social',
    icon: MessageSquare,
    iconBg: 'bg-rose-500/10 text-rose-500 border-rose-500/20',
    iconColor: 'text-rose-500',
    includedFeatures: 'Context-aware GPT-4o DM reply, sentiment classification, conversation memory record.',
    tooltipExplanation:
      'Billed per outbound message generated by the AI agent in response to incoming Instagram DMs or Facebook Messenger threads.',
  },
  {
    id: 'rate-2',
    platform: 'WhatsApp Standard',
    action: 'WhatsApp Standard Region Reply',
    tokens: 15,
    costUsd: '$0.015',
    category: 'whatsapp',
    icon: Send,
    iconBg: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20',
    iconColor: 'text-emerald-600',
    includedFeatures: 'Covers US, Canada, Latin America, Africa, Asia-Pacific. Meta Cloud API delivery included.',
    tooltipExplanation:
      'Meta Cloud API rates for standard geographical regions (US, LATAM, APAC, MEA) including session window management and message encryption.',
  },
  {
    id: 'rate-3',
    platform: 'WhatsApp Premium',
    action: 'WhatsApp Premium Region Reply (EU / UK)',
    tokens: 130,
    costUsd: '$0.130',
    category: 'whatsapp',
    icon: Send,
    iconBg: 'bg-teal-500/10 text-teal-600 dark:text-teal-400 border-teal-500/20',
    iconColor: 'text-teal-600',
    includedFeatures: 'GDPR-compliant routing, EU datacenter data residency, UK/EU telco surcharge pass-through.',
    tooltipExplanation:
      'Meta imposes higher per-conversation carrier surcharges in European Union nations and the United Kingdom. Token costs reflect direct Meta carrier pass-through.',
  },
  {
    id: 'rate-4',
    platform: 'Media Turn',
    action: 'Media Turn (Image Analysis or Voice Note)',
    tokens: 70,
    costUsd: '$0.070',
    category: 'voice',
    icon: Mic,
    iconBg: 'bg-purple-500/10 text-purple-500 border-purple-500/20',
    iconColor: 'text-purple-500',
    includedFeatures: 'GPT-4o Vision OCR photo inspection, or ElevenLabs synthesized cloned voice note audio.',
    tooltipExplanation:
      'Applies whenever the agent receives an image for optical recognition or sends a natural audio voice note cloned with your chosen brand vocal profile.',
  },
  {
    id: 'rate-5',
    platform: 'Live Voice Call',
    action: 'Real-Time Telephony Call with Cloned Voice',
    tokens: 200,
    costUsd: '$0.200 / min',
    category: 'voice',
    icon: PhoneCall,
    iconBg: 'bg-amber-500/10 text-amber-500 border-amber-500/20',
    iconColor: 'text-amber-500',
    includedFeatures: 'Barge-in speech detection, 280ms low-latency streaming voice, PSTN telephony carrier link.',
    tooltipExplanation:
      'Billed per 60-second connection block on inbound and outbound telephone calls. Includes full-duplex conversational audio with natural interruptions.',
  },
  {
    id: 'rate-6',
    platform: 'CRM / Tools',
    action: 'CRM / Database Tool Call',
    tokens: 5,
    costUsd: '$0.005',
    category: 'crm',
    icon: Database,
    iconBg: 'bg-blue-500/10 text-blue-500 border-blue-500/20',
    iconColor: 'text-blue-500',
    includedFeatures: 'Real-time HubSpot lead creation, Salesforce deal progression, Google Sheets row append.',
    tooltipExplanation:
      'Execution of agent tool parameters to query or mutate external systems of record with validation and schema checking.',
  },
  {
    id: 'rate-7',
    platform: 'Knowledge Base RAG',
    action: 'Document Vectorization & RAG Ingestion',
    tokens: 10,
    costUsd: '$0.010 / doc',
    category: 'rag',
    icon: FileText,
    iconBg: 'bg-indigo-500/10 text-indigo-500 border-indigo-500/20',
    iconColor: 'text-indigo-500',
    includedFeatures: 'Chunking, text embeddings generation, semantic index storage in Zivofly vector memory.',
    tooltipExplanation:
      'One-time cost to parse PDF, Word, or markdown documents, extract semantic knowledge, and store embeddings for instant agent retrieval.',
  },
];

// Initial Granular Ledger Transactions (empty for new accounts)
const INITIAL_LEDGER: LedgerTransaction[] = [];

// ==========================================
// MAIN BILLING & TOKENS PAGE COMPONENT
// ==========================================

export const BillingTokensPage: React.FC = () => {
  // Navigation Tabs state matching Zivofly design
  const [activeTab, setActiveTab] = useState<'packages' | 'usage' | 'rates'>('packages');

  // Balance & Health state (starts at 0 for fresh accounts)
  const [tokenBalance, setTokenBalance] = useState<number>(0);
  const [isSimulatedLowBalance, setIsSimulatedLowBalance] = useState<boolean>(false);

  // Auto-Recharge State
  const [autoRechargeEnabled, setAutoRechargeEnabled] = useState<boolean>(false);
  const [thresholdTokens, setThresholdTokens] = useState<string>('5000');
  const [triggerBundle, setTriggerBundle] = useState<string>('growth');
  const [monthlySpendCap, setMonthlySpendCap] = useState<number>(200);
  const [isSavingAutoRecharge, setIsSavingAutoRecharge] = useState<boolean>(false);

  // Custom Slider Top-Up State
  const [customDollarAmount, setCustomDollarAmount] = useState<number>(75);

  // Interactive ROI & Consumption Estimator State
  const [estimatorMessages, setEstimatorMessages] = useState<number>(4500);
  const [estimatorCallMinutes, setEstimatorCallMinutes] = useState<number>(300);
  const [estimatorDocsAndCrm, setEstimatorDocsAndCrm] = useState<number>(250);

  // Stripe Checkout Dialog State
  const [selectedBundleForCheckout, setSelectedBundleForCheckout] = useState<{
    name: string;
    tokens: number;
    price: number;
    bonusPercent?: number;
    isCustom?: boolean;
  } | null>(null);
  const [isProcessingStripe, setIsProcessingStripe] = useState<boolean>(false);

  // Filterable Audit Ledger State
  const [ledgerTransactions, setLedgerTransactions] = useState<LedgerTransaction[]>(INITIAL_LEDGER);
  const [ledgerFilter, setLedgerFilter] = useState<string>('all');
  const [ledgerSearch, setLedgerSearch] = useState<string>('');
  const [visibleLedgerCount, setVisibleLedgerCount] = useState<number>(6);

  // Search filter for rates card
  const [ratesSearchQuery, setRatesSearchQuery] = useState<string>('');

  // Active chart day tooltip state
  const [activeChartDay, setActiveChartDay] = useState<DailyBurnData | null>(
    DAILY_BURN_DATA[DAILY_BURN_DATA.length - 1] || null,
  );
  const autoRechargeSwitchId = useId();

  // Low balance threshold check
  const isLowBalance = isSimulatedLowBalance || tokenBalance < 5000;

  // Real-time currency conversions
  const cashValueUsd = (tokenBalance / 1000).toLocaleString('en-US', {
    style: 'currency',
    currency: 'USD',
  });
  const estimatedRunwayDays = Math.max(1, Math.round(tokenBalance / 2150));

  // Custom Token calculation with bonus scaling
  const customCalculations = useMemo(() => {
    let bonusRate = 0;
    if (customDollarAmount >= 250) {
      bonusRate = 0.4;
    } else if (customDollarAmount >= 100) {
      bonusRate = 0.2;
    } else if (customDollarAmount >= 50) {
      bonusRate = 0.1;
    }
    const baseTokens = customDollarAmount * 1000;
    const bonusTokens = Math.round(baseTokens * bonusRate);
    const totalTokens = baseTokens + bonusTokens;
    return {
      baseTokens,
      bonusTokens,
      totalTokens,
      bonusRate: bonusRate * 100,
      whatsappDeliverables: Math.round(totalTokens / 15),
      voiceMinutesDeliverables: Math.round(totalTokens / 200),
      crmDeliverables: Math.round(totalTokens / 5),
    };
  }, [customDollarAmount]);

  // ROI Estimator Projected Tokens & Package Recommendation
  const estimatorCalculations = useMemo(() => {
    const rawTokens = estimatorMessages * 15 + estimatorCallMinutes * 200 + estimatorDocsAndCrm * 7;
    const bufferTokens = Math.round(rawTokens * 1.1);
    const totalProjectedTokens = Math.max(5000, bufferTokens);
    const estimatedCostUsd = (totalProjectedTokens / 1000).toFixed(2);
    let recommendedBundle = PREPACKAGED_BUNDLES[1]; // Growth default
    if (totalProjectedTokens <= 20000) {
      recommendedBundle = PREPACKAGED_BUNDLES[0];
    } else if (totalProjectedTokens <= 60000) {
      recommendedBundle = PREPACKAGED_BUNDLES[1];
    } else if (totalProjectedTokens <= 150000) {
      recommendedBundle = PREPACKAGED_BUNDLES[2];
    } else {
      recommendedBundle = PREPACKAGED_BUNDLES[3];
    }
    return {
      totalProjectedTokens,
      estimatedCostUsd,
      recommendedBundle,
    };
  }, [estimatorMessages, estimatorCallMinutes, estimatorDocsAndCrm]);

  // Filtered Ledger
  const filteredLedger = useMemo(() => {
    return ledgerTransactions.filter((tx) => {
      const matchesFilter =
        ledgerFilter === 'all' ||
        (ledgerFilter === 'whatsapp' && tx.channel === 'whatsapp') ||
        (ledgerFilter === 'voice' && tx.channel === 'voice') ||
        (ledgerFilter === 'social' && (tx.channel === 'instagram' || tx.channel === 'messenger')) ||
        (ledgerFilter === 'crm' && (tx.channel === 'crm' || tx.channel === 'rag')) ||
        (ledgerFilter === 'topup' && tx.channel === 'topup');
      const matchesSearch =
        tx.actionDescription.toLowerCase().includes(ledgerSearch.toLowerCase()) ||
        tx.targetCustomer.toLowerCase().includes(ledgerSearch.toLowerCase());
      return matchesFilter && matchesSearch;
    });
  }, [ledgerTransactions, ledgerFilter, ledgerSearch]);

  // Filtered Consumption Rates
  const filteredRates = useMemo(() => {
    if (!ratesSearchQuery.trim()) return CONSUMPTION_RATES_DATA;
    const q = ratesSearchQuery.toLowerCase();
    return CONSUMPTION_RATES_DATA.filter(
      (item) =>
        item.platform.toLowerCase().includes(q) ||
        item.action.toLowerCase().includes(q) ||
        item.includedFeatures.toLowerCase().includes(q),
    );
  }, [ratesSearchQuery]);

  // Toggle Auto-Recharge
  const handleToggleAutoRecharge = () => {
    const next = !autoRechargeEnabled;
    setAutoRechargeEnabled(next);
    if (next) {
      toast.success('Autonomous Balance Protection is now ACTIVE');
    } else {
      toast.info('Auto-recharge paused: your agents will stop when balance hits 0.');
    }
  };

  // Save Auto-Recharge Settings
  const handleSaveAutoRecharge = () => {
    setIsSavingAutoRecharge(true);
    setTimeout(() => {
      setIsSavingAutoRecharge(false);
      toast.success(
        `Auto-recharge saved: Trigger at <${Number(thresholdTokens).toLocaleString()} tokens, purchasing ${triggerBundle === 'starter' ? 'Starter ($20)' : triggerBundle === 'growth' ? 'Growth ($50)' : 'Business Pro ($100)'} with a $${monthlySpendCap}/mo limit.`,
      );
    }, 400);
  };

  // Trigger Stripe Payment Simulation
  const handleConfirmPayment = () => {
    if (!selectedBundleForCheckout) return;
    toast.info('Stripe payments coming soon!');
    setSelectedBundleForCheckout(null);
  };
  return (
    <Div className="space-y-8">
      {/* ============================================================ */}
      {/* TOP HEADER & BREADCRUMB (Matches Zivofly Page Pattern)        */}
      {/* ============================================================ */}
      <Div className="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-6">
        <Div>
          <Div className="flex items-center gap-3">
            <T className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">Billing & Tokens</T>
            <Div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/10 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 dark:text-emerald-400 border border-emerald-500/20 font-mono">
              <ZIcon
                as={Zap}
                className="size-3 text-emerald-600 dark:text-emerald-400 fill-emerald-600 dark:fill-emerald-400"
              />
              1,000 Tokens = $1.00 USD
            </Div>
          </Div>
          <Div className="mt-1 text-sm text-muted-foreground">
            Manage prepaid token balances, autonomous auto-recharge, usage analytics, and channel deduction rates.
          </Div>
        </Div>

        <Div className="flex items-center gap-2.5">
          <Btn
            onPress={() => {
              setIsSimulatedLowBalance(!isSimulatedLowBalance);
              if (!isSimulatedLowBalance) {
                toast.warning('Simulating low balance condition (<5,000 Tokens)');
              } else {
                toast.success('Restored normal healthy balance indicator');
              }
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-card px-3 py-2 text-xs font-medium text-muted-foreground hover:text-foreground hover:bg-accent transition-colors shadow-2xs cursor-pointer"
          >
            <ZIcon as={AlertTriangle} className="size-3.5 text-amber-500" />
            <T>{isLowBalance ? 'Reset Alert' : 'Test Low Balance Alert'}</T>
          </Btn>

          <Btn
            onPress={() => {
              setActiveTab('packages');
              const el = document.getElementById('bundles-grid-section');
              el?.scrollIntoView({
                behavior: 'smooth',
              });
            }}
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 text-white px-4 py-2 text-xs font-semibold shadow-xs transition-all cursor-pointer"
          >
            <ZIcon as={Coins} className="size-4" />
            <T>Top Up Tokens</T>
          </Btn>
        </Div>
      </Div>

      {/* Low-Balance Warning Alert Banner */}
      {isLowBalance && (
        <Div className="surface-card border-amber-500/30 bg-amber-500/10 p-4 sm:p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 animate-in fade-in duration-200">
          <Div className="flex items-start sm:items-center gap-3">
            <Div className="flex size-10 items-center justify-center rounded-xl bg-amber-500/20 text-amber-600 dark:text-amber-400 shrink-0">
              <ZIcon as={AlertTriangle} className="size-5" />
            </Div>
            <Div className="space-y-0.5">
              <Div className="flex items-center gap-2">
                <T className="text-sm font-bold text-amber-900 dark:text-amber-300">
                  Low Token Balance Warning ({tokenBalance.toLocaleString()} Tokens Remaining)
                </T>
                <Div className="text-[10px] font-bold uppercase tracking-wider bg-amber-500/20 text-amber-700 dark:text-amber-300 px-2 py-0.5 rounded-md">
                  Urgent
                </Div>
              </Div>
              <T className="text-xs text-amber-800/90 dark:text-amber-200/90">
                Your token balance is under 5,000 tokens. Incoming customer voice calls and WhatsApp messages may pause
                if balance hits zero.
              </T>
            </Div>
          </Div>

          <Btn
            onPress={() => {
              const growthBundle = PREPACKAGED_BUNDLES[1];
              setSelectedBundleForCheckout({
                name: growthBundle.name,
                tokens: growthBundle.totalTokens,
                price: growthBundle.price,
                bonusPercent: growthBundle.bonusPercent,
              });
            }}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white px-4 py-2 text-xs font-semibold shrink-0 cursor-pointer shadow-xs"
          >
            <ZIcon as={Zap} className="size-3.5" />
            <T>Instant Top-Up $50 (+10% Bonus)</T>
          </Btn>
        </Div>
      )}

      {/* Navigation Tabs Bar (Matches AgentDetailPage styling) */}
      <Div className="flex gap-2 border-b border-border pb-px overflow-x-auto">
        {[
          {
            key: 'packages',
            label: 'Token Balance & Packages',
            icon: Coins,
            badge: `${(tokenBalance / 1000).toFixed(1)}k tokens`,
          },
          {
            key: 'usage',
            label: 'Usage & Real-Time Ledger',
            icon: Activity,
            badge: '7-Day Burn',
          },
          {
            key: 'rates',
            label: 'Action Rates & ROI Calculator',
            icon: Calculator,
            badge: 'GPT-4o Rates',
          },
        ].map((tab) => (
          <Btn
            key={tab.key}
            onPress={() => setActiveTab(tab.key as any)}
            className={`border-b-2 px-4 py-2.5 text-sm font-medium transition-colors whitespace-nowrap flex items-center gap-2 cursor-pointer ${activeTab === tab.key ? 'border-primary text-foreground font-semibold' : 'border-transparent text-muted-foreground hover:text-foreground'}`}
          >
            <tab.icon className="size-4" />
            <T>{tab.label}</T>
            <Div
              className={`text-[10px] font-mono px-2 py-0.5 rounded-full ${activeTab === tab.key ? 'bg-primary/10 text-primary font-bold' : 'bg-muted text-muted-foreground'}`}
            >
              {tab.badge}
            </Div>
          </Btn>
        ))}
      </Div>

      {/* ============================================================ */}
      {/* TAB 1: TOKEN BALANCE, AUTO-RECHARGE & TOP-UP PACKAGES        */}
      {/* ============================================================ */}
      {activeTab === 'packages' && (
        <Div className="space-y-8 animate-in fade-in duration-200">
          {/* Balance & Auto-Recharge Grid */}
          <Div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            {/* Hero Balance Card (7 cols) */}
            <Div
              className={`lg:col-span-7 surface-card p-6 sm:p-7 flex flex-col justify-between relative overflow-hidden transition-all ${isLowBalance ? 'border-amber-500/40 ring-2 ring-amber-500/20' : ''}`}
            >
              <Div className="space-y-4">
                <Div className="flex items-center justify-between gap-3">
                  <Div className="flex items-center gap-3">
                    <Div className="size-11 rounded-xl bg-accent flex items-center justify-center shrink-0">
                      <ZIcon as={Coins} className="size-5.5 text-primary" />
                    </Div>
                    <Div>
                      <Div className="text-xs font-bold uppercase tracking-wider text-muted-foreground block">
                        Current Token Balance
                      </Div>
                      <T className="text-[11px] text-muted-foreground">
                        Available across active AI agents & telephony lines
                      </T>
                    </Div>
                  </Div>

                  <Div
                    className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold border ${isLowBalance ? 'bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/30' : 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20'}`}
                  >
                    <Div
                      className={`size-1.5 rounded-full animate-pulse ${isLowBalance ? 'bg-amber-500' : 'bg-emerald-500'}`}
                    />
                    <T>{isLowBalance ? 'Low Reserve Alert' : 'Healthy Reserve'}</T>
                  </Div>
                </Div>

                {/* Metric Display */}
                <Div className="pt-2">
                  <Div className="flex items-baseline gap-3 flex-wrap">
                    <T className="text-4xl sm:text-5xl font-extrabold tracking-tight text-foreground font-mono">
                      {tokenBalance.toLocaleString()}
                    </T>
                    <T className="text-base sm:text-lg font-bold text-muted-foreground">Tokens</T>
                    <Div className="text-sm font-semibold text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 px-2.5 py-0.5 rounded-lg border border-emerald-500/20 font-mono">
                      ≈ {cashValueUsd} USD
                    </Div>
                  </Div>
                </Div>

                {/* Runway & Burn bar */}
                <Div className="space-y-2 pt-1">
                  <Div className="flex items-center justify-between text-xs text-muted-foreground">
                    <Div className="flex items-center gap-1.5">
                      <ZIcon as={Activity} className="size-3.5 text-primary" />
                      <T>Projected Runway:</T>
                      <T className="text-foreground font-semibold font-semibold">~{estimatedRunwayDays} days</T>
                      <T className="text-[11px]">(at 7-day velocity)</T>
                    </Div>
                    <T>Avg. Burn: ~2,150 tokens/day</T>
                  </Div>

                  <Div className="h-2 w-full rounded-full bg-muted overflow-hidden">
                    <Div
                      className={`h-full rounded-full transition-all duration-500 ${isLowBalance ? 'bg-amber-500' : 'bg-gradient-to-r from-emerald-500 to-teal-400'}`}
                      style={{
                        width: `${Math.min(100, Math.max(12, (tokenBalance / 50000) * 100))}%`,
                      }}
                    />
                  </Div>
                </Div>
              </Div>

              {/* Card Footer */}
              <Div className="pt-5 mt-5 border-t border-border flex items-center justify-between gap-4 flex-wrap text-xs text-muted-foreground">
                <Div className="flex items-center gap-4 flex-wrap">
                  <Div className="inline-flex items-center gap-1.5">
                    <ZIcon as={ShieldCheck} className="size-3.5 text-emerald-600" />
                    <T>Stripe Vault Certified</T>
                  </Div>
                  <Div className="inline-flex items-center gap-1.5">
                    <ZIcon as={Clock} className="size-3.5 text-muted-foreground" />
                    <T>Tokens Never Expire</T>
                  </Div>
                </Div>

                <Btn
                  onPress={() => setActiveTab('rates')}
                  className="text-primary hover:underline font-semibold flex items-center gap-1 cursor-pointer"
                >
                  <T>View action cost schedule</T>
                  <ZIcon as={ChevronRight} className="size-3" />
                </Btn>
              </Div>
            </Div>

            {/* Auto-Recharge Control Center (5 cols) */}
            <Div className="lg:col-span-5 surface-card p-6 sm:p-7 flex flex-col justify-between space-y-5">
              <Div className="space-y-4">
                <Div className="flex items-center justify-between gap-3">
                  <Div className="flex items-center gap-3">
                    <Div className="size-11 rounded-xl bg-accent flex items-center justify-center shrink-0">
                      <ZIcon
                        as={RefreshCw}
                        className={`size-5 transition-colors ${autoRechargeEnabled ? 'text-emerald-600 dark:text-emerald-400 animate-spin-slow' : 'text-muted-foreground'}`}
                      />
                    </Div>
                    <Div>
                      <Div className="flex items-center gap-2">
                        <T className="text-sm font-bold text-foreground">Autonomous Protection</T>
                        {autoRechargeEnabled ? (
                          <Div className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 dark:text-emerald-400 border border-emerald-500/20">
                            <Div className="size-1.5 rounded-full bg-emerald-500" />
                            ACTIVE
                          </Div>
                        ) : (
                          <Div className="inline-flex items-center gap-1 rounded-full bg-muted px-2 py-0.5 text-[10px] font-medium text-muted-foreground border border-border">
                            <Div className="size-1.5 rounded-full bg-muted-foreground/60" />
                            OFF
                          </Div>
                        )}
                      </Div>
                      <T className="text-[11px] text-muted-foreground">
                        Prevent dropped live calls and WhatsApp disconnects
                      </T>
                    </Div>
                  </Div>

                  {/* Master Switch - Solid Emerald Green when ON */}
                  <Btn
                    onPress={handleToggleAutoRecharge}
                    className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-hidden focus:ring-2 focus:ring-emerald-500 focus:ring-offset-2 ${autoRechargeEnabled ? 'bg-emerald-600 shadow-sm shadow-emerald-600/30' : 'bg-muted border border-input'}`}
                  >
                    <T className="sr-only">Toggle auto-recharge</T>
                    <Div
                      className={`pointer-events-none inline-block size-5 transform rounded-full bg-white shadow-md ring-0 transition duration-200 ease-in-out ${autoRechargeEnabled ? 'translate-x-5' : 'translate-x-0'}`}
                    />
                  </Btn>
                </Div>

                {/* Configuration Drawer */}
                {autoRechargeEnabled ? (
                  <Div className="rounded-xl border border-border bg-muted/40 p-4 space-y-3.5 animate-in fade-in duration-200">
                    <Div className="flex items-center gap-2 text-xs font-semibold text-foreground">
                      <ZIcon as={CheckCircle2} className="size-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                      <T>Auto-recharge rule active</T>
                    </Div>

                    <Div className="space-y-3 text-xs">
                      {/* Threshold Selector */}
                      <Div className="space-y-1.5">
                        <Div className="text-[11px] font-semibold text-foreground flex items-center justify-between">
                          <T>Recharge automatically when balance drops below:</T>
                          <T className="font-mono text-muted-foreground">Threshold</T>
                        </Div>
                        <Select
                          value={thresholdTokens}
                          onChange={(e) => setThresholdTokens(e.target.value)}
                          className="w-full rounded-xl border border-input bg-card px-3 py-2 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary shadow-2xs font-medium cursor-pointer"
                        >
                          <Option value="2500">2,500 Tokens (~$2.50 safety margin)</Option>
                          <Option value="5000">5,000 Tokens (Recommended • ~$5.00)</Option>
                          <Option value="10000">10,000 Tokens (~$10.00 buffer)</Option>
                          <Option value="20000">20,000 Tokens (High-traffic line • ~$20.00)</Option>
                        </Select>
                      </Div>

                      {/* Package Selector */}
                      <Div className="space-y-1.5">
                        <Div className="text-[11px] font-semibold text-foreground flex items-center justify-between">
                          <T>Auto-purchase bundle:</T>
                          <T className="font-mono text-muted-foreground">Bundle</T>
                        </Div>
                        <Select
                          value={triggerBundle}
                          onChange={(e) => setTriggerBundle(e.target.value)}
                          className="w-full rounded-xl border border-input bg-card px-3 py-2 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary shadow-2xs font-medium cursor-pointer"
                        >
                          <Option value="starter">Starter Package: 20,000 Tokens ($20)</Option>
                          <Option value="growth">Growth Package: 55,000 Tokens ($50) • +10% Bonus</Option>
                          <Option value="business_pro">Business Pro: 120,000 Tokens ($100) • +20% Bonus</Option>
                        </Select>
                      </Div>

                      {/* Monthly Budget Cap */}
                      <Div className="space-y-1.5">
                        <Div className="text-[11px] font-semibold text-foreground flex items-center justify-between">
                          <T>Maximum monthly spend limit:</T>
                          <T className="font-mono text-muted-foreground">Safety Cap</T>
                        </Div>
                        <Div className="relative">
                          <Div className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground font-mono text-xs">
                            $
                          </Div>
                          <Input
                            value={monthlySpendCap}
                            onChangeText={(v: string) =>
                              ((e) => setMonthlySpendCap(Number(e.target.value)))({
                                target: {
                                  value: v,
                                },
                              } as any)
                            }
                            className="w-full rounded-xl border border-input bg-card pl-7 pr-3 py-2 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary shadow-2xs font-mono font-medium"
                            keyboardType="numeric"
                          />
                        </Div>
                      </Div>
                    </Div>

                    {/* Stored Card + Save Button */}
                    <Div className="flex items-center justify-between gap-2 pt-2 border-t border-border">
                      <Div className="flex items-center gap-1.5 text-[11px] text-muted-foreground font-mono">
                        <ZIcon as={CreditCard} className="size-3.5 text-foreground" />
                        <T>Visa •••• 4242</T>
                      </Div>

                      <Div className="flex items-center gap-2">
                        <Btn
                          onPress={() => {
                            toast.info('Opening Stripe Customer Portal to update card details…');
                          }}
                          className="px-2.5 py-1.5 text-[11px] font-medium text-muted-foreground hover:text-foreground hover:bg-accent rounded-lg border border-border transition-colors cursor-pointer"
                        >
                          Update Card
                        </Btn>

                        <Btn
                          disabled={isSavingAutoRecharge}
                          onPress={handleSaveAutoRecharge}
                          className="rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground px-3.5 py-1.5 text-[11px] font-semibold transition-colors disabled:opacity-50 cursor-pointer shadow-2xs"
                        >
                          {isSavingAutoRecharge ? 'Saving…' : 'Save Config'}
                        </Btn>
                      </Div>
                    </Div>
                  </Div>
                ) : (
                  <Div className="rounded-xl border border-border bg-muted/30 p-4 text-xs text-muted-foreground space-y-2.5">
                    <T className="font-semibold text-foreground">Auto-recharge is currently disabled.</T>
                    <T className="text-[11px] leading-relaxed">
                      If your balance hits zero, live customer calls will immediately disconnect and incoming
                      WhatsApp/Instagram replies will fail to send.
                    </T>
                    <Btn
                      onPress={handleToggleAutoRecharge}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground px-3.5 py-2 text-xs font-semibold shadow-2xs transition-colors cursor-pointer"
                    >
                      <T>Enable Autonomous Protection</T>
                      <ZIcon as={ChevronRight} className="size-3.5" />
                    </Btn>
                  </Div>
                )}
              </Div>

              <Div className="text-[11px] text-muted-foreground flex items-center justify-between pt-1 border-t border-border">
                <T>Billed via Stripe Billing</T>
                <T className="font-mono text-[10px] text-muted-foreground">ID: cus_89104829</T>
              </Div>
            </Div>
          </Div>

          {/* Bundles Grid (4 Cards) */}
          <Div className="space-y-4 pt-2">
            <Div>
              <T className="text-xl font-bold tracking-tight text-foreground">Prepaid Token Bundles</T>
              <T className="text-xs text-muted-foreground">
                Choose a pre-packaged tier with graduated volume bonuses. Credits apply instantly.
              </T>
            </Div>

            <Div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
              {PREPACKAGED_BUNDLES.map((pkg) => {
                const isHighlight = pkg.isPopular;
                return (
                  <Div key={pkg.id} className="relative flex flex-col group">
                    {/* Luminous Light Green Under-Glow from underneath the box */}
                    {isHighlight && (
                      <Div className="absolute -inset-1 rounded-3xl bg-gradient-to-b from-emerald-500/20 via-emerald-500/35 to-teal-400/40 blur-xl opacity-80 group-hover:opacity-100 transition-opacity pointer-events-none -z-10" />
                    )}

                    <Div
                      className={`surface-card flex flex-col justify-between relative overflow-hidden transition-all duration-200 h-full rounded-2xl ${isHighlight ? 'border-2 border-emerald-500/60 dark:border-emerald-400/70 bg-card shadow-[0_16px_40px_-8px_rgba(16,185,129,0.35)] dark:shadow-[0_20px_50px_-8px_rgba(16,185,129,0.45)]' : 'hover:border-border/80 shadow-xs'}`}
                    >
                      {/* Bonus Banner */}
                      {pkg.bonusPercent && (
                        <Div
                          className={`px-3 py-1.5 text-center text-[10px] font-bold tracking-wider uppercase ${isHighlight ? 'bg-emerald-500/15 text-emerald-800 dark:text-emerald-200 border-b border-emerald-500/30' : 'bg-muted text-foreground border-b border-border'}`}
                        >
                          +{pkg.bonusPercent}% Bonus (+{pkg.bonusTokens.toLocaleString()} Free Tokens)
                        </Div>
                      )}

                      <Div className="p-5 sm:p-6 space-y-4">
                        <Div>
                          <Div className="flex items-center justify-between">
                            <T className="text-base font-bold text-foreground">{pkg.name}</T>
                            {isHighlight && (
                              <Div className="text-[10px] font-bold text-emerald-700 dark:text-emerald-300 bg-emerald-500/20 px-2 py-0.5 rounded-full border border-emerald-500/30">
                                Most Popular
                              </Div>
                            )}
                          </Div>
                          <Div className="text-xs text-muted-foreground mt-1 line-clamp-2 leading-relaxed">
                            {pkg.description}
                          </Div>
                        </Div>

                        {/* Price and Tokens */}
                        <Div className="pt-2 border-t border-border">
                          <Div className="flex items-baseline gap-1.5">
                            <T className="text-3xl font-extrabold text-foreground font-mono">${pkg.price}</T>
                            <T className="text-xs text-muted-foreground font-medium">USD one-time</T>
                          </Div>

                          <Div className="mt-1 flex items-center justify-between flex-wrap gap-1">
                            <T className="text-sm font-bold text-emerald-600 dark:text-emerald-400 font-mono">
                              {pkg.totalTokens.toLocaleString()} Tokens
                            </T>
                            <T className="text-[10px] text-muted-foreground font-mono">{pkg.perTokenRate}</T>
                          </Div>
                        </Div>

                        {/* Deliverables Metric */}
                        <Div className="rounded-xl border border-border bg-muted/40 p-2.5 space-y-1 text-[11px] text-muted-foreground">
                          <Div className="flex items-center justify-between">
                            <T>WhatsApp replies:</T>
                            <T className="text-foreground font-mono font-semibold">
                              ~{pkg.equivalentMetrics.whatsappReplies.toLocaleString()}
                            </T>
                          </Div>
                          <Div className="flex items-center justify-between">
                            <T>Voice call minutes:</T>
                            <T className="text-foreground font-mono font-semibold">
                              ~{pkg.equivalentMetrics.callMinutes} mins
                            </T>
                          </Div>
                        </Div>

                        {/* Highlights */}
                        <Div className="space-y-1.5 pt-1">
                          {pkg.highlights.map((item, idx) => (
                            <Div key={idx} className="flex items-start gap-2 text-xs text-muted-foreground">
                              <ZIcon as={Check} className="size-3.5 text-emerald-600 shrink-0 mt-0.5" />
                              <T className="leading-tight">{item}</T>
                            </Div>
                          ))}
                        </Div>
                      </Div>

                      {/* Action Button */}
                      <Div className="p-5 sm:p-6 pt-0">
                        <Btn
                          onPress={() => {
                            setSelectedBundleForCheckout({
                              name: pkg.name,
                              tokens: pkg.totalTokens,
                              price: pkg.price,
                              bonusPercent: pkg.bonusPercent,
                            });
                          }}
                          className={`w-full py-2.5 px-4 rounded-xl text-xs font-semibold flex items-center justify-center gap-2 transition-all cursor-pointer shadow-xs ${isHighlight ? 'bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 text-white shadow-emerald-600/20' : 'bg-primary text-primary-foreground hover:opacity-95'}`}
                        >
                          <ZIcon as={CreditCard} className="size-3.5" />
                          <T>Buy with Stripe (${pkg.price})</T>
                        </Btn>
                      </Div>
                    </Div>
                  </Div>
                );
              })}
            </Div>
          </Div>

          {/* Interactive Custom Token Slider Card */}
          <Div className="surface-card p-6 sm:p-7 space-y-5">
            <Div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border pb-4">
              <Div>
                <Div className="flex items-center gap-2">
                  <ZIcon as={SlidersHorizontal} className="size-4 text-primary" />
                  <T className="text-base font-bold text-foreground">Custom Token Slider Top-Up</T>
                  <Div className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-accent text-accent-foreground">
                    Flexible Budget
                  </Div>
                </Div>
                <Div className="text-xs text-muted-foreground mt-0.5">
                  Drag the slider or specify any custom dollar budget from $10 to $1,000. Volume bonuses scale
                  automatically.
                </Div>
              </Div>

              {customCalculations.bonusRate > 0 && (
                <Div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 text-xs font-semibold font-mono">
                  <ZIcon as={Sparkles} className="size-3.5" />
                  <T>+{customCalculations.bonusRate}% Volume Bonus Active!</T>
                </Div>
              )}
            </Div>

            {/* Slider Controls & Summary */}
            <Div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
              <Div className="lg:col-span-8 space-y-4">
                <Div className="flex items-center justify-between">
                  <T className="text-xs text-muted-foreground">Select Custom Budget:</T>
                  <Div className="flex items-center gap-1 font-mono text-xl font-bold text-foreground">
                    <T>$</T>
                    <Input
                      value={customDollarAmount}
                      onChangeText={(v: string) =>
                        ((e) => setCustomDollarAmount(Math.max(10, Math.min(1000, Number(e.target.value)))))({
                          target: {
                            value: v,
                          },
                        } as any)
                      }
                      className="w-24 text-right rounded-lg border border-input bg-card px-2 py-0.5 text-lg font-bold text-foreground font-mono focus:border-emerald-500 focus:outline-none"
                      keyboardType="numeric"
                    />
                    <T className="text-xs text-muted-foreground font-normal">USD</T>
                  </Div>
                </Div>

                <Input
                  value={customDollarAmount}
                  onChangeText={(v: string) =>
                    ((e) => setCustomDollarAmount(Number(e.target.value)))({
                      target: {
                        value: v,
                      },
                    } as any)
                  }
                  className="w-full h-2.5 bg-muted rounded-lg appearance-none cursor-pointer accent-emerald-600"
                />

                <Div className="flex justify-between text-[10px] text-muted-foreground font-mono">
                  <T>$10 (Min)</T>
                  <T>$50 (+10% Bonus)</T>
                  <T>$100 (+20% Bonus)</T>
                  <T>$250 (+40% Bonus)</T>
                  <T>$1,000 (Enterprise)</T>
                </Div>
              </Div>

              {/* Summary */}
              <Div className="lg:col-span-4 rounded-xl border border-border bg-muted/40 p-4 space-y-3">
                <Div>
                  <Div className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground block">
                    Calculated Allocation
                  </Div>
                  <Div className="flex items-baseline gap-1.5 mt-0.5">
                    <T className="text-2xl font-extrabold text-foreground font-mono">
                      {customCalculations.totalTokens.toLocaleString()}
                    </T>
                    <T className="text-xs text-muted-foreground">Tokens</T>
                  </Div>
                  {customCalculations.bonusTokens > 0 && (
                    <Div className="text-[11px] text-emerald-600 dark:text-emerald-400 font-semibold font-mono block">
                      Includes +{customCalculations.bonusTokens.toLocaleString()} bonus tokens
                    </Div>
                  )}
                </Div>

                <Div className="space-y-1.5 pt-2 border-t border-border text-xs text-muted-foreground">
                  <Div className="flex items-center justify-between">
                    <T>WhatsApp messages:</T>
                    <T className="text-foreground font-mono font-semibold">
                      ~{customCalculations.whatsappDeliverables.toLocaleString()}
                    </T>
                  </Div>
                  <Div className="flex items-center justify-between">
                    <T>Voice call minutes:</T>
                    <T className="text-foreground font-mono font-semibold">
                      ~{customCalculations.voiceMinutesDeliverables.toLocaleString()} mins
                    </T>
                  </Div>
                  <Div className="flex items-center justify-between">
                    <T>CRM tool updates:</T>
                    <T className="text-foreground font-mono font-semibold">
                      ~{customCalculations.crmDeliverables.toLocaleString()} calls
                    </T>
                  </Div>
                </Div>

                <Btn
                  onPress={() => {
                    setSelectedBundleForCheckout({
                      name: `Custom $${customDollarAmount} Package`,
                      tokens: customCalculations.totalTokens,
                      price: customDollarAmount,
                      bonusPercent: customCalculations.bonusRate > 0 ? customCalculations.bonusRate : undefined,
                      isCustom: true,
                    });
                  }}
                  className="w-full mt-2 py-2 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 text-white font-semibold text-xs transition-colors flex items-center justify-center gap-1.5 shadow-xs cursor-pointer"
                >
                  <ZIcon as={CreditCard} className="size-3.5" />
                  <T>Buy with Stripe (${customDollarAmount})</T>
                </Btn>
              </Div>
            </Div>
          </Div>
        </Div>
      )}

      {/* ============================================================ */}
      {/* TAB 2: USAGE ANALYTICS & REAL-TIME LEDGER                    */}
      {/* ============================================================ */}
      {activeTab === 'usage' && (
        <Div className="space-y-6 animate-in fade-in duration-200">
          {/* 7-Day Burn Chart Card */}
          <Div className="surface-card p-6 space-y-4">
            <Div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border pb-3">
              <Div>
                <Div className="text-base font-bold text-foreground flex items-center gap-2">
                  <ZIcon as={Activity} className="size-4.5 text-emerald-600" />
                  <T>7-Day Daily Consumption Distribution</T>
                </Div>
                <T className="text-xs text-muted-foreground">
                  Click or hover over any bar to inspect daily channel breakdown
                </T>
              </Div>

              {activeChartDay && (
                <Div className="flex items-center gap-3 text-xs font-mono bg-muted/50 px-3 py-1.5 rounded-xl border border-border">
                  <T className="font-semibold text-foreground">
                    {activeChartDay.day} ({activeChartDay.date}):
                  </T>
                  {activeChartDay.totalTokens > 0 ? (
                    <>
                      <T className="font-bold text-emerald-600 dark:text-emerald-400">
                        -{activeChartDay.totalTokens.toLocaleString()} Tokens
                      </T>
                      <T className="text-[11px] text-muted-foreground">
                        (Calls: {activeChartDay.voiceTokens} | WA: {activeChartDay.whatsappTokens} | Social:{' '}
                        {activeChartDay.socialTokens})
                      </T>
                    </>
                  ) : (
                    <T className="text-muted-foreground">0 tokens consumed</T>
                  )}
                </Div>
              )}
            </Div>

            {/* Visual Stacked Bars */}
            <Div className="pt-4 pb-2">
              <Div className="grid grid-cols-7 gap-2 sm:gap-4 items-end h-44 sm:h-48 w-full">
                {DAILY_BURN_DATA.map((d) => {
                  const maxTokens = 7500;
                  const heightPercent =
                    d.totalTokens > 0 ? Math.min(100, Math.max(15, (d.totalTokens / maxTokens) * 100)) : 8;
                  const isSelected = activeChartDay?.day === d.day;
                  return (
                    <Div
                      key={d.day}
                      onPress={() => setActiveChartDay(d)}
                      className="group flex flex-col items-center justify-end h-full gap-2 cursor-pointer"
                    >
                      <T className="text-[10px] font-mono text-muted-foreground group-hover:text-foreground font-semibold group-hover:scale-105 transition-all">
                        {d.totalTokens >= 1000 ? `${(d.totalTokens / 1000).toFixed(1)}k` : d.totalTokens}
                      </T>

                      <Div className="w-full max-w-[48px] h-full flex items-end">
                        <Div
                          className={`w-full rounded-xl transition-all duration-300 relative overflow-hidden flex flex-col justify-end ${isSelected ? 'ring-2 ring-emerald-500 shadow-md shadow-emerald-500/10' : 'hover:brightness-110'} ${d.totalTokens === 0 ? 'bg-muted/40 border border-dashed border-border' : ''}`}
                          style={{
                            height: `${heightPercent}%`,
                          }}
                        >
                          {d.totalTokens > 0 && (
                            <>
                              <Div
                                className="w-full bg-amber-500"
                                style={{
                                  height: `${(d.voiceTokens / d.totalTokens) * 100}%`,
                                }}
                              />
                              <Div
                                className="w-full bg-emerald-600"
                                style={{
                                  height: `${(d.whatsappTokens / d.totalTokens) * 100}%`,
                                }}
                              />
                              <Div
                                className="w-full bg-rose-500"
                                style={{
                                  height: `${(d.socialTokens / d.totalTokens) * 100}%`,
                                }}
                              />
                              <Div
                                className="w-full bg-blue-500"
                                style={{
                                  height: `${(d.toolTokens / d.totalTokens) * 100}%`,
                                }}
                              />
                            </>
                          )}
                        </Div>
                      </Div>

                      <T
                        className={`text-xs font-semibold transition-colors ${isSelected ? 'text-foreground font-bold' : 'text-muted-foreground'}`}
                      >
                        {d.day}
                      </T>
                    </Div>
                  );
                })}
              </Div>

              {/* Legend */}
              <Div className="flex items-center justify-center gap-5 pt-5 text-xs text-muted-foreground border-t border-border mt-3 flex-wrap">
                <Div className="flex items-center gap-1.5">
                  <Div className="size-2.5 rounded-sm bg-amber-500" />
                  <T>Phone Calls (200 t/min)</T>
                </Div>
                <Div className="flex items-center gap-1.5">
                  <Div className="size-2.5 rounded-sm bg-emerald-600" />
                  <T>WhatsApp (15-130 t)</T>
                </Div>
                <Div className="flex items-center gap-1.5">
                  <Div className="size-2.5 rounded-sm bg-rose-500" />
                  <T>Instagram / FB (5 t)</T>
                </Div>
                <Div className="flex items-center gap-1.5">
                  <Div className="size-2.5 rounded-sm bg-blue-500" />
                  <T>CRM & Tools (5-10 t)</T>
                </Div>
              </Div>
            </Div>
          </Div>

          {/* Granular Audit Ledger Card */}
          <Div className="surface-card overflow-hidden">
            {/* Filter & Search Bar */}
            <Div className="p-5 border-b border-border space-y-4">
              <Div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <Div>
                  <T className="text-base font-bold text-foreground">Live Transaction Feed</T>
                  <T className="text-xs text-muted-foreground">
                    Showing latest deductions and top-ups ({filteredLedger.length} events found)
                  </T>
                </Div>

                {/* Search */}
                <Div className="relative w-full sm:w-64">
                  <ZIcon
                    as={Search}
                    className="size-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
                  />
                  <Input
                    placeholder="Search action or customer..."
                    value={ledgerSearch}
                    onChangeText={(v: string) =>
                      ((e) => setLedgerSearch(e.target.value))({
                        target: {
                          value: v,
                        },
                      } as any)
                    }
                    className="w-full rounded-xl border border-input bg-card pl-9 pr-3 py-1.5 text-xs text-foreground placeholder:text-muted-foreground focus:border-emerald-500 focus:outline-none shadow-2xs"
                  />
                  {ledgerSearch && (
                    <Btn
                      onPress={() => setLedgerSearch('')}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground cursor-pointer"
                    >
                      <ZIcon as={X} className="size-3" />
                    </Btn>
                  )}
                </Div>
              </Div>

              {/* Filter Pills */}
              <Div className="flex items-center gap-1.5 flex-wrap">
                {[
                  {
                    key: 'all',
                    label: 'All Operations',
                  },
                  {
                    key: 'whatsapp',
                    label: 'WhatsApp',
                  },
                  {
                    key: 'voice',
                    label: 'Phone Calls',
                  },
                  {
                    key: 'social',
                    label: 'Instagram / FB',
                  },
                  {
                    key: 'crm',
                    label: 'CRM & Tools',
                  },
                  {
                    key: 'topup',
                    label: 'Top-Ups',
                  },
                ].map((pill) => (
                  <Btn
                    key={pill.key}
                    onPress={() => {
                      setLedgerFilter(pill.key);
                      setVisibleLedgerCount(6);
                    }}
                    className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${ledgerFilter === pill.key ? 'bg-primary text-primary-foreground shadow-2xs' : 'bg-accent text-accent-foreground hover:opacity-80'}`}
                  >
                    {pill.label}
                  </Btn>
                ))}
              </Div>
            </Div>

            {/* List */}
            <Div className="divide-y divide-border">
              {ledgerTransactions.length === 0 ? (
                <Div className="p-12 text-center space-y-3">
                  <Div className="size-10 rounded-xl bg-accent flex items-center justify-center mx-auto text-muted-foreground">
                    <ZIcon as={Activity} className="size-5" />
                  </Div>
                  <Div className="space-y-1">
                    <T className="text-sm font-semibold text-foreground">No token activity recorded yet</T>
                    <Div className="text-xs text-muted-foreground max-w-sm mx-auto">
                      Real-time token deductions, live phone minutes, and top-up receipts will appear here as your
                      agents answer messages.
                    </Div>
                  </Div>
                </Div>
              ) : filteredLedger.length === 0 ? (
                <Div className="p-8 text-center text-xs text-muted-foreground">
                  No deduction logs matched your filter.
                </Div>
              ) : (
                filteredLedger.slice(0, visibleLedgerCount).map((item) => {
                  const isCredit = item.tokens > 0;
                  return (
                    <Div
                      key={item.id}
                      className="p-4 sm:px-6 flex items-center justify-between gap-4 hover:bg-muted/20 transition-colors"
                    >
                      <Div className="flex items-center gap-3.5 min-w-0">
                        {/* Channel Icon */}
                        <Div
                          className={`size-10 rounded-xl flex items-center justify-center shrink-0 border ${isCredit ? 'bg-emerald-500/10 text-emerald-600 border-emerald-500/20' : item.channel === 'voice' ? 'bg-amber-500/10 text-amber-500 border-amber-500/20' : item.channel === 'whatsapp' ? 'bg-emerald-500/10 text-emerald-600 border-emerald-500/20' : item.channel === 'crm' ? 'bg-blue-500/10 text-blue-500 border-blue-500/20' : 'bg-rose-500/10 text-rose-500 border-rose-500/20'}`}
                        >
                          {isCredit ? (
                            <ZIcon as={CreditCard} className="size-4.5" />
                          ) : item.channel === 'voice' ? (
                            <ZIcon as={PhoneCall} className="size-4.5" />
                          ) : item.channel === 'whatsapp' ? (
                            <ZIcon as={Send} className="size-4.5" />
                          ) : item.channel === 'crm' ? (
                            <ZIcon as={Database} className="size-4.5" />
                          ) : (
                            <ZIcon as={MessageSquare} className="size-4.5" />
                          )}
                        </Div>

                        {/* Title & Metadata */}
                        <Div className="min-w-0 space-y-0.5">
                          <Div className="text-xs sm:text-sm font-bold text-foreground block truncate">
                            {item.actionDescription}
                          </Div>
                          <Div className="flex items-center gap-2 text-[11px] text-muted-foreground flex-wrap">
                            <T className="font-medium text-foreground/80">{item.targetCustomer}</T>
                            <T>•</T>
                            <T>{item.timestamp}</T>
                          </Div>
                        </Div>
                      </Div>

                      {/* Token Deduction */}
                      <Div className="text-right shrink-0">
                        <Div
                          className={`font-mono text-xs sm:text-sm font-bold block ${isCredit ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-600 dark:text-amber-400'}`}
                        >
                          {isCredit ? `+${item.tokens.toLocaleString()}` : `${item.tokens.toLocaleString()}`} Tokens
                        </Div>
                        <T className="text-[10px] text-muted-foreground font-mono">{item.costUsd}</T>
                      </Div>
                    </Div>
                  );
                })
              )}
            </Div>

            {/* Load More Pagination */}
            {filteredLedger.length > visibleLedgerCount && (
              <Div className="p-4 border-t border-border text-center bg-muted/20">
                <Btn
                  onPress={() => setVisibleLedgerCount((prev) => prev + 5)}
                  className="text-xs font-semibold text-primary hover:underline cursor-pointer"
                >
                  Load More Transactions ({filteredLedger.length - visibleLedgerCount} remaining)
                </Btn>
              </Div>
            )}
          </Div>
        </Div>
      )}

      {/* ============================================================ */}
      {/* TAB 3: ACTION RATES & ROI CALCULATOR                         */}
      {/* ============================================================ */}
      {activeTab === 'rates' && (
        <Div className="space-y-8 animate-in fade-in duration-200">
          {/* Rate Card Table */}
          <Div className="space-y-4">
            <Div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
              <Div>
                <T className="text-xl font-bold tracking-tight text-foreground">Consumption Rate Card</T>
                <T className="text-xs text-muted-foreground">
                  Deterministic token burn schedule powered by GPT-4o engine action triggers.
                </T>
              </Div>

              {/* Search */}
              <Div className="relative w-full sm:w-64">
                <ZIcon
                  as={Search}
                  className="size-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
                />
                <Input
                  placeholder="Search rates by action..."
                  value={ratesSearchQuery}
                  onChangeText={(v: string) =>
                    ((e) => setRatesSearchQuery(e.target.value))({
                      target: {
                        value: v,
                      },
                    } as any)
                  }
                  className="w-full rounded-xl border border-input bg-card pl-9 pr-3 py-1.5 text-xs text-foreground placeholder:text-muted-foreground focus:border-emerald-500 focus:outline-none shadow-2xs"
                />
              </Div>
            </Div>

            <Div className="surface-card overflow-hidden">
              <Div className="overflow-x-auto">
                <Div className="w-full text-left text-xs border-collapse">
                  <Div>
                    <Div className="border-b border-border bg-muted/40 text-muted-foreground font-semibold">
                      <Div scope="col" className="py-3.5 px-4 sm:px-6">
                        Platform Channel
                      </Div>
                      <Div scope="col" className="py-3.5 px-4">
                        Operational Action
                      </Div>
                      <Div scope="col" className="py-3.5 px-4 text-right">
                        Token Deduction
                      </Div>
                      <Div scope="col" className="py-3.5 px-4 text-right">
                        Effective Cost (USD)
                      </Div>
                      <Div scope="col" className="py-3.5 px-6 hidden md:table-cell">
                        Included Features & Details
                      </Div>
                    </Div>
                  </Div>
                  <Div className="divide-y divide-border">
                    {filteredRates.map((rate) => {
                      const IconComponent = rate.icon;
                      return (
                        <Div key={rate.id} className="hover:bg-muted/20 transition-colors group">
                          {/* Platform */}
                          <Div className="py-3.5 px-4 sm:px-6 font-semibold text-foreground">
                            <Div className="flex items-center gap-2.5">
                              <Div
                                className={`flex size-8 items-center justify-center rounded-lg border shrink-0 ${rate.iconBg}`}
                              >
                                <IconComponent className="size-4" />
                              </Div>
                              <T>{rate.platform}</T>
                            </Div>
                          </Div>

                          {/* Action Name */}
                          <Div className="py-3.5 px-4 text-foreground font-medium">
                            <Div className="flex items-center gap-1.5">
                              <T>{rate.action}</T>
                              <T className="text-muted-foreground hover:text-foreground cursor-help">
                                <ZIcon as={HelpCircle} className="size-3 text-muted-foreground" />
                              </T>
                            </Div>
                          </Div>

                          {/* Token Deduction */}
                          <Div className="py-3.5 px-4 text-right">
                            <Div className="inline-flex items-center gap-1 font-mono font-bold text-foreground bg-muted/60 px-2 py-0.5 rounded-md border border-border">
                              <ZIcon as={Zap} className="size-3 text-amber-500 fill-amber-500" />
                              <T>{rate.tokens}</T>
                              <T className="text-[10px] text-muted-foreground font-normal">Tokens</T>
                            </Div>
                          </Div>

                          {/* Cost USD */}
                          <Div className="py-3.5 px-4 text-right font-mono font-bold text-emerald-600 dark:text-emerald-400">
                            {rate.costUsd}
                          </Div>

                          {/* Included Features */}
                          <Div className="py-3.5 px-6 text-muted-foreground text-[11px] leading-relaxed hidden md:table-cell max-w-sm">
                            {rate.includedFeatures}
                          </Div>
                        </Div>
                      );
                    })}
                  </Div>
                </Div>
              </Div>

              <Div className="p-4 bg-muted/20 border-t border-border flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-muted-foreground">
                <Div className="flex items-center gap-2">
                  <ZIcon as={HelpCircle} className="size-4 text-muted-foreground" />
                  <T>Notice: WhatsApp Premium EU surcharge rates reflect strict Meta regional carrier fees.</T>
                </Div>
                <Btn
                  className="text-primary font-semibold hover:underline inline-flex items-center gap-1"
                  onPress={() => openLink('https://developers.facebook.com/docs/whatsapp/pricing')}
                >
                  <T>Read Meta Pricing Specs</T>
                  <ZIcon as={ExternalLink} className="size-3" />
                </Btn>
              </Div>
            </Div>
          </Div>

          {/* ROI Calculator Card */}
          <Div className="surface-card p-6 sm:p-7 space-y-6">
            <Div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 border-b border-border pb-4">
              <Div>
                <Div className="flex items-center gap-2">
                  <ZIcon as={Calculator} className="size-4 text-emerald-600" />
                  <T className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                    Interactive ROI Planner
                  </T>
                </Div>
                <Div className="text-lg font-bold tracking-tight text-foreground mt-0.5">
                  Monthly Token Need Calculator
                </Div>
                <Div className="text-xs text-muted-foreground mt-0.5">
                  Adjust your projected message and call volumes to determine the most cost-effective package.
                </Div>
              </Div>
            </Div>

            <Div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
              {/* Sliders */}
              <Div className="lg:col-span-7 space-y-5">
                <Div className="space-y-1.5">
                  <Div className="flex items-center justify-between text-xs">
                    <Div className="font-semibold text-foreground flex items-center gap-1.5">
                      <ZIcon as={Send} className="size-3.5 text-emerald-600" />
                      <T>Monthly WhatsApp & Social Replies:</T>
                    </Div>
                    <T className="font-mono font-bold text-foreground">{estimatorMessages.toLocaleString()} msgs</T>
                  </Div>
                  <Input
                    value={estimatorMessages}
                    onChangeText={(v: string) =>
                      ((e) => setEstimatorMessages(Number(e.target.value)))({
                        target: {
                          value: v,
                        },
                      } as any)
                    }
                    className="w-full h-2 bg-muted rounded-lg appearance-none cursor-pointer accent-emerald-600"
                  />
                </Div>

                <Div className="space-y-1.5">
                  <Div className="flex items-center justify-between text-xs">
                    <Div className="font-semibold text-foreground flex items-center gap-1.5">
                      <ZIcon as={PhoneCall} className="size-3.5 text-amber-500" />
                      <T>Monthly Phone Call Minutes:</T>
                    </Div>
                    <T className="font-mono font-bold text-foreground">{estimatorCallMinutes.toLocaleString()} mins</T>
                  </Div>
                  <Input
                    value={estimatorCallMinutes}
                    onChangeText={(v: string) =>
                      ((e) => setEstimatorCallMinutes(Number(e.target.value)))({
                        target: {
                          value: v,
                        },
                      } as any)
                    }
                    className="w-full h-2 bg-muted rounded-lg appearance-none cursor-pointer accent-amber-500"
                  />
                </Div>

                <Div className="space-y-1.5">
                  <Div className="flex items-center justify-between text-xs">
                    <Div className="font-semibold text-foreground flex items-center gap-1.5">
                      <ZIcon as={Database} className="size-3.5 text-blue-500" />
                      <T>CRM Tool Syncs & Knowledge Documents:</T>
                    </Div>
                    <T className="font-mono font-bold text-foreground">{estimatorDocsAndCrm.toLocaleString()} syncs</T>
                  </Div>
                  <Input
                    value={estimatorDocsAndCrm}
                    onChangeText={(v: string) =>
                      ((e) => setEstimatorDocsAndCrm(Number(e.target.value)))({
                        target: {
                          value: v,
                        },
                      } as any)
                    }
                    className="w-full h-2 bg-muted rounded-lg appearance-none cursor-pointer accent-blue-500"
                  />
                </Div>
              </Div>

              {/* Recommendation Box */}
              <Div className="lg:col-span-5 rounded-2xl border border-emerald-500/30 bg-emerald-500/5 p-5 space-y-4">
                <Div className="flex items-center justify-between">
                  <T className="text-[11px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                    Recommended Strategy
                  </T>
                  <Div className="text-xs font-semibold px-2 py-0.5 rounded-full bg-emerald-600 text-white">
                    Best Fit
                  </Div>
                </Div>

                <Div>
                  <T className="text-xs text-muted-foreground">Estimated Monthly Burn:</T>
                  <Div className="flex items-baseline gap-2 mt-0.5">
                    <T className="text-3xl font-extrabold text-foreground font-mono">
                      {estimatorCalculations.totalProjectedTokens.toLocaleString()}
                    </T>
                    <T className="text-sm font-bold text-muted-foreground">Tokens</T>
                    <T className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 font-mono">
                      (≈ ${estimatorCalculations.estimatedCostUsd}/mo)
                    </T>
                  </Div>
                </Div>

                <Div className="surface-card p-3 space-y-1 text-xs">
                  <Div className="flex items-center justify-between">
                    <T className="text-muted-foreground">Optimal Tier:</T>
                    <T className="text-foreground font-semibold">
                      {estimatorCalculations.recommendedBundle.name} Package
                    </T>
                  </Div>
                  <Div className="flex items-center justify-between">
                    <T className="text-muted-foreground">Included Allocation:</T>
                    <T className="font-mono font-semibold text-emerald-600 dark:text-emerald-400">
                      {estimatorCalculations.recommendedBundle.totalTokens.toLocaleString()} Tokens ($
                      {estimatorCalculations.recommendedBundle.price})
                    </T>
                  </Div>
                </Div>

                <Btn
                  onPress={() => {
                    const b = estimatorCalculations.recommendedBundle;
                    setSelectedBundleForCheckout({
                      name: b.name,
                      tokens: b.totalTokens,
                      price: b.price,
                      bonusPercent: b.bonusPercent,
                    });
                  }}
                  className="w-full py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 text-white font-semibold text-xs transition-colors flex items-center justify-center gap-2 shadow-xs cursor-pointer"
                >
                  <T>Apply This Package (${estimatorCalculations.recommendedBundle.price})</T>
                  <ZIcon as={ArrowRight} className="size-3.5" />
                </Btn>
              </Div>
            </Div>
          </Div>
        </Div>
      )}

      {/* ============================================================ */}
      {/* STRIPE CHECKOUT SIMULATION MODAL (Matches Zivofly Modal UI)  */}
      {/* ============================================================ */}
      {selectedBundleForCheckout && (
        <Div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in duration-150">
          <Div
            onPress={(e) => e.stopPropagation()}
            className="surface-card w-full max-w-md rounded-2xl overflow-hidden shadow-2xl flex flex-col animate-in zoom-in-95 duration-200"
          >
            {/* Header */}
            <Div className="p-5 border-b border-border flex items-center justify-between">
              <Div className="flex items-center gap-3">
                <Div className="size-10 rounded-xl bg-accent flex items-center justify-center shrink-0">
                  <ZIcon as={CreditCard} className="size-5 text-emerald-600" />
                </Div>
                <Div>
                  <T className="text-base font-bold text-foreground">Stripe Secure Checkout</T>
                  <T className="text-xs text-muted-foreground">Instant token credit to Zivofly account</T>
                </Div>
              </Div>

              <Btn
                onPress={() => setSelectedBundleForCheckout(null)}
                className="p-1 rounded-lg text-muted-foreground hover:text-foreground hover:bg-accent transition-colors cursor-pointer"
              >
                <ZIcon as={X} className="size-4.5" />
              </Btn>
            </Div>

            {/* Modal Body */}
            <Div className="p-6 space-y-4">
              <Div className="rounded-xl border border-border bg-muted/40 p-4 space-y-2 text-xs">
                <Div className="flex items-center justify-between">
                  <T className="font-semibold text-foreground">{selectedBundleForCheckout.name}</T>
                  <T className="font-mono font-bold text-foreground">${selectedBundleForCheckout.price}.00 USD</T>
                </Div>
                <Div className="flex items-center justify-between text-muted-foreground">
                  <T>Tokens to receive:</T>
                  <T className="font-mono font-bold text-emerald-600 dark:text-emerald-400">
                    +{selectedBundleForCheckout.tokens.toLocaleString()} Tokens
                  </T>
                </Div>
                {selectedBundleForCheckout.bonusPercent && (
                  <Div className="flex items-center justify-between text-[11px] text-emerald-600 dark:text-emerald-400 font-semibold pt-1 border-t border-border">
                    <T>Bonus applied:</T>
                    <T>+{selectedBundleForCheckout.bonusPercent}% Bonus</T>
                  </Div>
                )}
              </Div>

              {/* Saved Card */}
              <Div className="space-y-2 text-xs">
                <Div className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider block">
                  Payment Method
                </Div>

                <Div className="rounded-xl border border-input bg-card p-3 flex items-center justify-between gap-3 shadow-2xs">
                  <Div className="flex items-center gap-2.5">
                    <Div className="flex size-7 items-center justify-center rounded-md bg-blue-600 text-white font-bold text-[10px]">
                      VISA
                    </Div>
                    <Div>
                      <Div className="font-medium text-foreground block">Visa ending in •••• 4242</Div>
                      <T className="text-[10px] text-muted-foreground">Default • Expires 12/28</T>
                    </Div>
                  </Div>
                  <Div className="text-[10px] font-bold text-emerald-600 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">
                    Verified
                  </Div>
                </Div>
              </Div>
            </Div>

            {/* Modal Footer */}
            <Div className="p-4 border-t border-border bg-muted/20 flex flex-col gap-2 shrink-0">
              <Btn
                onPress={handleConfirmPayment}
                className="w-full py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 text-white font-semibold text-xs transition-colors flex items-center justify-center gap-2 shadow-xs cursor-pointer"
              >
                <ZIcon as={Lock} className="size-3.5" />
                <T>Stripe Payments Coming Soon</T>
              </Btn>

              <Div className="flex items-center justify-center gap-1.5 text-[10px] text-muted-foreground">
                <ZIcon as={ShieldCheck} className="size-3 text-muted-foreground" />
                <T>256-bit SSL encrypted • Powered by Stripe Payments</T>
              </Div>
            </Div>
          </Div>
        </Div>
      )}
    </Div>
  );
};

/* PORT notes:
 * - range input: replaced by number box
 */
