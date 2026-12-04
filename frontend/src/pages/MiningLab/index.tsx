import React, { useState } from 'react'
import {
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  Tooltip,
} from 'recharts'
import {
  Sparkles,
  Play,
  Heart,
  Hash,
  Boxes,
  Network,
  Info,
} from 'lucide-react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { analyticsApi, miningApi } from '../../services/api'
import { useAppStore } from '../../store/appStore'
import { useToast } from '../../components/ui/ToastProvider'
import SentimentBar from '../../components/charts/SentimentBar'
import DataTable from '../../components/ui/DataTable'
import ReviewDrawer from '../../components/ui/ReviewDrawer'
import EmptyState from '../../components/ui/EmptyState'
import { formatPct } from '../../utils/formatters'
import type { Review, AssociationRule } from '../../types'

type ActiveTab = 'sentiment' | 'topics' | 'clustering' | 'association'

export const MiningLab: React.FC = () => {
  const queryClient = useQueryClient()
  const { toast } = useToast()
  const { activeDatasetId, activeDatasetName } = useAppStore()

  const [activeTab, setActiveTab] = useState<ActiveTab>('sentiment')
  const [nTopics, setNTopics] = useState(8)
  const [kClusters, setKClusters] = useState(5)
  const [minSupport, setMinSupport] = useState(0.04)
  const [minConfidence, setMinConfidence] = useState(0.25)

  // Drawer state
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [drawerReviews, setDrawerReviews] = useState<Review[]>([])
  const [drawerTitle, setDrawerTitle] = useState('')

  // Mutations
  const sentimentMutation = useMutation({
    mutationFn: async () => {
      await miningApi.runSentiment(activeDatasetId!)
      return miningApi.runAspects(activeDatasetId!)
    },
    onSuccess: () => {
      toast('VADER & Aspect Sentiment Mining complete!', 'success')
      queryClient.invalidateQueries({ queryKey: ['mining-sentiment', activeDatasetId] })
    },
    onError: (err: any) => toast(err?.response?.data?.detail || err?.message || 'Sentiment mining failed', 'error'),
  })

  const topicMutation = useMutation({
    mutationFn: () => miningApi.runTopics(activeDatasetId!, nTopics),
    onSuccess: () => {
      toast(`TF-IDF + NMF Topic modeling extracted ${nTopics} topics!`, 'success')
      queryClient.invalidateQueries({ queryKey: ['mining-topics', activeDatasetId] })
    },
    onError: (err: any) => toast(err?.response?.data?.detail || err?.message || 'Topic mining failed', 'error'),
  })

  const clusterMutation = useMutation({
    mutationFn: () => miningApi.runClustering(activeDatasetId!, kClusters),
    onSuccess: () => {
      toast(`K-Means clustering completed with k=${kClusters}!`, 'success')
      queryClient.invalidateQueries({ queryKey: ['mining-clusters', activeDatasetId] })
    },
    onError: (err: any) => toast(err?.response?.data?.detail || err?.message || 'Clustering failed', 'error'),
  })

  const associationMutation = useMutation({
    mutationFn: () => miningApi.runAssociation(activeDatasetId!, minSupport, minConfidence),
    onSuccess: () => {
      toast('Apriori Frequent Itemsets & Rules generated!', 'success')
      queryClient.invalidateQueries({ queryKey: ['mining-rules', activeDatasetId] })
    },
    onError: (err: any) => toast(err?.response?.data?.detail || err?.message || 'Association rule mining failed', 'error'),
  })

  // Queries for results
  const {data: sentiment} = useQuery({
    queryKey: ['mining-sentiment', activeDatasetId],
    queryFn: async () => (await analyticsApi.sentimentDist(activeDatasetId!, 'category')).data,
    enabled: !!activeDatasetId,
  })
  const {data: topics} = useQuery({
    queryKey: ['mining-topics', activeDatasetId],
    queryFn: () => miningApi.latest(activeDatasetId!, 'topics'),
    enabled: !!activeDatasetId,
  })
  const {data: clusters} = useQuery({
    queryKey: ['mining-clusters', activeDatasetId],
    queryFn: () => miningApi.latest(activeDatasetId!, 'clustering'),
    enabled: !!activeDatasetId,
  })
  const {data: rules} = useQuery({
    queryKey: ['mining-rules', activeDatasetId],
    queryFn: () => miningApi.latest(activeDatasetId!, 'association'),
    enabled: !!activeDatasetId,
  })
  if (!activeDatasetId) {
    return (
      <EmptyState
        icon={Sparkles}
        title="No Dataset Selected"
        description="Choose a dataset from the top command bar to run machine learning models, clustering algorithms, and association discovery."
      />
    )
  }

  const openDrawer = (title: string, reviews: Review[]) => {
    setDrawerTitle(title)
    setDrawerReviews(reviews)
    setDrawerOpen(true)
  }

  const sentimentPieData = [
    {name: 'Positive', value: sentiment?.positive ?? 0, color: '#377E75'},
    {name: 'Neutral', value: sentiment?.neutral ?? 0, color: '#D9D8CC'},
    {name: 'Negative', value: sentiment?.negative ?? 0, color: '#E36B4B'},
  ]
  return (
    <div className="space-y-8 max-w-7xl mx-auto pb-16">
      {/* Header */}
      <div>
        <span className="section-label">Module 4 • Unsupervised & Lexical Mining</span>
        <h1 className="font-display text-3xl font-semibold text-pine mt-1">Mining Laboratory</h1>
        <p className="text-graphite font-body text-sm mt-1 max-w-2xl">
          Apply VADER lexicon scoring, Non-Negative Matrix Factorization (NMF), K-Means clustering,
          and Apriori association rule discovery to extract underlying customer behavioral patterns.
        </p>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-stone gap-2">
        <button
          onClick={() => setActiveTab('sentiment')}
          className={`pb-3 px-4 text-xs font-mono font-semibold flex items-center gap-2 border-b-2 transition-all ${
            activeTab === 'sentiment'
              ? 'border-teal text-teal'
              : 'border-transparent text-graphite hover:text-pine'
          }`}
        >
          <Heart size={14} /> Sentiment Analysis
        </button>
        <button
          onClick={() => setActiveTab('topics')}
          className={`pb-3 px-4 text-xs font-mono font-semibold flex items-center gap-2 border-b-2 transition-all ${
            activeTab === 'topics'
              ? 'border-teal text-teal'
              : 'border-transparent text-graphite hover:text-pine'
          }`}
        >
          <Hash size={14} /> Topic Discovery (NMF)
        </button>
        <button
          onClick={() => setActiveTab('clustering')}
          className={`pb-3 px-4 text-xs font-mono font-semibold flex items-center gap-2 border-b-2 transition-all ${
            activeTab === 'clustering'
              ? 'border-teal text-teal'
              : 'border-transparent text-graphite hover:text-pine'
          }`}
        >
          <Boxes size={14} /> K-Means Clustering
        </button>
        <button
          onClick={() => setActiveTab('association')}
          className={`pb-3 px-4 text-xs font-mono font-semibold flex items-center gap-2 border-b-2 transition-all ${
            activeTab === 'association'
              ? 'border-teal text-teal'
              : 'border-transparent text-graphite hover:text-pine'
          }`}
        >
          <Network size={14} /> Association Rules (Apriori)
        </button>
      </div>

      {/* TAB 1: Sentiment Analysis */}
      {activeTab === 'sentiment' && (
        <div className="space-y-6">
          <div className="card-editorial flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <span className="section-label">Lexicon + VADER Engine</span>
              <h3 className="font-display text-xl text-pine font-semibold">
                Corpus Polarity Classification
              </h3>
              <p className="text-xs text-graphite font-body">
                Classifies review sentiment using rule-based VADER compound metrics calibrated for consumer jargon.
              </p>
            </div>
            <button
              onClick={() => sentimentMutation.mutate()}
              disabled={sentimentMutation.isPending}
              className="btn-primary flex items-center gap-2"
            >
              <Play size={16} />
              {sentimentMutation.isPending ? 'Computing Polarity...' : 'Run Sentiment Analysis'}
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Donut Chart */}
            <div className="card-editorial flex flex-col items-center justify-center p-6">
              <span className="section-label mb-2">Aggregate Distribution</span>
              <div className="w-56 h-56">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={sentimentPieData}
                      dataKey="value"
                      nameKey="name"
                      innerRadius={55}
                      outerRadius={80}
                      paddingAngle={4}
                    >
                      {sentimentPieData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="flex items-center gap-4 text-xs font-mono mt-2">
                {sentimentPieData.map(e => <span key={e.name}>{e.value} {e.name}</span>)}
              </div>
            </div>

            {/* Category Breakdown */}
            <div className="card-editorial lg:col-span-2 space-y-4">
              <span className="section-label">Dimensional Breakdown</span>
              <h4 className="font-display text-base text-pine font-semibold">
                Sentiment by Product Category
              </h4>
              <div className="space-y-3 pt-2">
                {sentiment?.by_group?.map((g: {group: string, positive: number, neutral: number, negative: number}) =>
                  <div key={g.group}>{g.group}<SentimentBar positive={g.positive} neutral={g.neutral} negative={g.negative} /></div>)}

              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: Topic Discovery */}
      {activeTab === 'topics' && (
        <div className="space-y-6">
          <div className="card-editorial flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <span className="section-label">Algorithm: TF-IDF + NMF</span>
              <h3 className="font-display text-xl text-pine font-semibold">
                Latent Topic Extraction
              </h3>
              <p className="text-xs text-graphite font-body">
                Decomposes document-term matrix into non-negative semantic components (NMF) with Frobenious norm.
              </p>
            </div>
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-2">
                <span className="text-xs font-mono text-graphite">Components (k):</span>
                <input
                  type="range"
                  min={5}
                  max={15}
                  value={nTopics}
                  onChange={(e) => setNTopics(Number(e.target.value))}
                  className="accent-teal w-24"
                />
                <span className="text-xs font-mono font-bold text-pine">{nTopics}</span>
              </div>
              <button
                onClick={() => topicMutation.mutate()}
                disabled={topicMutation.isPending}
                className="btn-primary flex items-center gap-2"
              >
                <Play size={16} />
                {topicMutation.isPending ? 'Extracting Topics...' : 'Run Topic Mining'}
              </button>
            </div>
          </div>

          {/* Topics Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {(topics?.topics ?? []).map((topic: {id: number, keywords: string[], doc_count: number, representative_reviews?: Review[]}) => (
              <div
                key={topic.id}
                className="card-editorial space-y-3 border-t-4 border-t-teal hover:shadow-md transition-shadow"
              >
                <div className="flex items-center justify-between">
                  <span className="badge-neutral font-mono">Topic #{topic.id}</span>
                  <span className="text-xs font-mono text-graphite">{topic.doc_count} reviews</span>
                </div>
                <h4 className="font-display font-semibold text-pine text-base">{topic.keywords.slice(0, 3).join(', ')}</h4>

                <div className="flex flex-wrap gap-1">
                  {topic.keywords.map((kw, i) => (
                    <span key={i} className="badge-citron">
                      {kw}
                    </span>
                  ))}
                </div>

                <div className="pt-2 border-t border-stone/40">
                  <button
                    onClick={() => openDrawer(`Topic #${topic.id}: ${topic.keywords.slice(0, 3).join(', ')}`, topic.representative_reviews ?? [])}
                    className="text-xs font-mono text-teal hover:underline"
                  >
                    View Representative Reviews →
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 3: Clustering */}
      {activeTab === 'clustering' && (
        <div className="space-y-6">
          <div className="card-editorial flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <span className="section-label">Algorithm: K-Means Clustering</span>
              <h3 className="font-display text-xl text-pine font-semibold">
                Customer Feedback Segmentation
              </h3>
              <p className="text-xs text-graphite font-body">
                Groups vector space embeddings into spherical clusters minimizing inertia across reviews.
              </p>
            </div>
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-2">
                <span className="text-xs font-mono text-graphite">Clusters (k):</span>
                <input
                  type="range"
                  min={3}
                  max={10}
                  value={kClusters}
                  onChange={(e) => setKClusters(Number(e.target.value))}
                  className="accent-teal w-24"
                />
                <span className="text-xs font-mono font-bold text-pine">{kClusters}</span>
              </div>
              <button
                onClick={() => clusterMutation.mutate()}
                disabled={clusterMutation.isPending}
                className="btn-primary flex items-center gap-2"
              >
                <Play size={16} />
                {clusterMutation.isPending ? 'Clustering Corpus...' : 'Run K-Means'}
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {(clusters?.clusters ?? []).map((c: {cluster_id: number, size: number, top_keywords: string[], representative_reviews?: Review[], sentiment_distribution?: Record<string, number>}) => (
              <div key={c.cluster_id} className="card-editorial space-y-4 border-l-4 border-l-pine">
                <div className="flex items-center justify-between">
                  <div>
                    <span className="section-label">Cluster {c.cluster_id}</span>
                    <h4 className="font-display text-lg font-semibold text-pine">{c.top_keywords.slice(0, 3).join(', ')}</h4>
                  </div>
                  <span className="font-mono text-xs text-graphite">{c.size} reviews</span>
                </div>

                <div className="space-y-1">
                  <span className="text-xs font-mono text-graphite uppercase tracking-wider">
                    Centroid Keywords:
                  </span>
                  <div className="flex flex-wrap gap-1">
                    {c.top_keywords.map((kw, i) => (
                      <span key={i} className="badge-neutral">
                        {kw}
                      </span>
                    ))}
                  </div>
                </div>

                <div>
                  <span className="text-xs font-mono text-graphite uppercase tracking-wider block mb-1">
                    Sentiment Distribution:
                  </span>
                  <SentimentBar
                    positive={c.sentiment_distribution?.positive ?? 0}
                    neutral={c.sentiment_distribution?.neutral ?? 0}
                    negative={c.sentiment_distribution?.negative ?? 0}
                  />
                </div>

                <div className="pt-2 border-t border-stone/40">
                  <button
                    onClick={() => openDrawer(`Cluster ${c.cluster_id}: ${c.top_keywords.slice(0, 3).join(', ')}`, c.representative_reviews ?? [])}
                    className="text-xs font-mono text-teal hover:underline"
                  >
                    Inspect Cluster Samples →
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 4: Association Rules */}
      {activeTab === 'association' && (
        <div className="space-y-6">
          <div className="card-editorial flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <span className="section-label">Algorithm: Apriori Frequent Itemsets</span>
              <h3 className="font-display text-xl text-pine font-semibold">
                Co-occurrence & Association Mining
              </h3>
              <p className="text-xs text-graphite font-body">
                Uncovers multi-aspect failure co-occurrences. Calculated from actual co-mentions in review corpus.
              </p>
            </div>
            <div className="flex items-center gap-4">
              <div className="text-xs font-mono text-graphite space-y-1">
                <div>Min Support: {minSupport}</div>
                <div>Min Confidence: {minConfidence}</div>
              </div>
              <button
                onClick={() => associationMutation.mutate()}
                disabled={associationMutation.isPending}
                className="btn-primary flex items-center gap-2"
              >
                <Play size={16} />
                {associationMutation.isPending ? 'Generating Rules...' : 'Run Apriori'}
              </button>
            </div>
          </div>

          <div className="card-editorial space-y-4">
            <div className="flex items-center gap-2 p-3 bg-ivory/50 rounded-xl border border-stone/60 text-xs text-graphite font-body">
              <Info size={16} className="text-teal flex-shrink-0" />
              <span>
                <strong>Algorithm Transparency:</strong> Rules are computed via Apriori lattice search on aspect transactions. Lift &gt; 1 indicates strong non-random co-occurrence.
              </span>
            </div>

            <DataTable<AssociationRule>
              columns={[
                {
                  key: 'antecedents',
                  header: 'Antecedent (Trigger Issue)',
                  render: (r) => (
                    <div className="flex flex-wrap gap-1">
                      {r.antecedents.map((a, i) => (
                        <span key={i} className="badge-negative">
                          {a}
                        </span>
                      ))}
                    </div>
                  ),
                },
                {
                  key: 'consequents',
                  header: 'Consequent (Associated Issue)',
                  render: (r) => (
                    <div className="flex flex-wrap gap-1">
                      {r.consequents.map((c, i) => (
                        <span key={i} className="badge-citron">
                          {c}
                        </span>
                      ))}
                    </div>
                  ),
                },
                {
                  key: 'support',
                  header: 'Support',
                  align: 'right',
                  render: (r) => (
                    <span className="font-mono text-xs">{formatPct(r.support * 100, 1)}</span>
                  ),
                },
                {
                  key: 'confidence',
                  header: 'Confidence',
                  align: 'right',
                  render: (r) => (
                    <span className="font-mono text-xs font-semibold">{formatPct(r.confidence * 100, 0)}</span>
                  ),
                },
                {
                  key: 'lift',
                  header: 'Lift Ratio',
                  align: 'right',
                  render: (r) => (
                    <span className="font-mono text-xs font-bold text-coral">
                      {r.lift.toFixed(2)}x
                    </span>
                  ),
                },
              ]}
              data={rules?.rules ?? []}
              pageSize={5}
            />
          </div>
        </div>
      )}

      {/* Review Drawer */}
      <ReviewDrawer
        isOpen={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        title={drawerTitle}
        reviews={drawerReviews}
      />
    </div>
  )
}
export default MiningLab
