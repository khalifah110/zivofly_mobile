// Ported from the website: src/components/KnowledgeManager.tsx
import { Div, T, Btn, Input, Icon as ZIcon } from '@/components/web';
import { FileInput, Select, Option } from '@/components/webExtra';
import React, { useState, useRef } from 'react';
import { Agent, KnowledgeDocument } from '@/shared/types';
import { apiFetch } from '@/shared/lib/api';
import {
  Database,
  FileText,
  Upload,
  Plus,
  Trash2,
  CheckCircle2,
  Search,
  Layers,
  FileUp,
  FileCheck,
  HardDrive,
  X,
  ChevronDown,
  ChevronUp,
  Loader2,
} from 'lucide-react-native';
import { toast } from 'sonner-native';
import { extractTextFromFile, ExtractedDocumentResult } from '@/shared/lib/fileTextExtractor';
interface KnowledgeManagerProps {
  agent: Agent;
  onUpdateAgent: (updated: Agent) => void;
}
export const KnowledgeManager: React.FC<KnowledgeManagerProps> = ({ agent, onUpdateAgent }) => {
  const [docName, setDocName] = useState('');
  const [docContent, setDocContent] = useState('');
  const [docType, setDocType] = useState<'pdf' | 'text' | 'faq'>('pdf');
  const [isUploading, setIsUploading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [testQueryResult, setTestQueryResult] = useState<string[] | null>(null);

  // Personal device upload state
  const [ingestMode, setIngestMode] = useState<'upload' | 'manual'>('upload');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [extractedResult, setExtractedResult] = useState<ExtractedDocumentResult | null>(null);
  const [isExtracting, setIsExtracting] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [showEditor, setShowEditor] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const handleUploadDoc = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!docName.trim() || !docContent.trim()) return;
    setIsUploading(true);
    try {
      const res = await apiFetch(`/api/agents/${agent.id}/knowledge/upload`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name: docName.endsWith('.pdf') || docName.endsWith('.txt') ? docName : `${docName}.${docType}`,
          content: docContent,
          type: docType,
        }),
      });
      const data = await res.json();
      if (data.agent) {
        onUpdateAgent(data.agent);
        setDocName('');
        setDocContent('');
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsUploading(false);
    }
  };
  const handleDeviceFileSelect = async (file: File) => {
    if (!file) return;
    setSelectedFile(file);
    setIsExtracting(true);
    setShowEditor(false);
    try {
      const result = await extractTextFromFile(file);
      setExtractedResult(result);
      setDocName(file.name);
      setDocContent(result.content);
      setDocType(result.type);
      toast.success(`Loaded "${file.name}" from personal device`);
    } catch (err) {
      console.error(err);
      toast.error('Could not extract text from document');
    } finally {
      setIsExtracting(false);
    }
  };
  const handleUploadDeviceDoc = async () => {
    if (!selectedFile && !docContent.trim()) {
      toast.error('Please select a document from your device');
      return;
    }
    const finalName = docName.trim() || selectedFile?.name || 'Document.pdf';
    const finalContent = docContent.trim() || extractedResult?.content || '';
    if (!finalContent) {
      toast.error('The document does not have readable content');
      return;
    }
    setIsUploading(true);
    try {
      const res = await apiFetch(`/api/agents/${agent.id}/knowledge/upload`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name: finalName,
          content: finalContent,
          type: docType,
        }),
      });
      const data = await res.json();
      if (data.agent) {
        onUpdateAgent(data.agent);
        setSelectedFile(null);
        setExtractedResult(null);
        setDocName('');
        setDocContent('');
        if (fileInputRef.current) {
          fileInputRef.current.value = '';
        }
        toast.success(`"${finalName}" indexed to vector database`);
      }
    } catch (err) {
      console.error(err);
      toast.error('Failed to vectorize document');
    } finally {
      setIsUploading(false);
    }
  };
  const handleResetDeviceDoc = () => {
    setSelectedFile(null);
    setExtractedResult(null);
    setDocName('');
    setDocContent('');
    setShowEditor(false);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };
  const handleDeleteDoc = async (docId: string) => {
    try {
      const res = await apiFetch(`/api/agents/${agent.id}/knowledge/${docId}`, {
        method: 'DELETE',
      });
      const data = await res.json();
      if (data.agent) {
        onUpdateAgent(data.agent);
      }
    } catch (err) {
      console.error(err);
    }
  };
  const handleAddSampleDoc = (template: { name: string; content: string; type: 'pdf' | 'faq' }) => {
    setDocName(template.name);
    setDocContent(template.content);
    setDocType(template.type);
  };
  const handleTestSearch = () => {
    if (!searchQuery.trim()) {
      setTestQueryResult(null);
      return;
    }
    const query = searchQuery.toLowerCase();
    const matches: string[] = [];
    (agent.knowledgeDocs || []).forEach((doc) => {
      const paras = doc.content.split(/\n\n+/);
      paras.forEach((p) => {
        if (
          p.toLowerCase().includes(query) ||
          query.split(' ').some((w) => w.length > 3 && p.toLowerCase().includes(w))
        ) {
          matches.push(p);
        }
      });
    });
    setTestQueryResult(matches.slice(0, 3));
  };
  const totalChunks = (agent.knowledgeDocs || []).reduce((acc, d) => acc + (d.chunkCount || 1), 0);
  return (
    <Div className="max-w-5xl mx-auto space-y-8 animate-in fade-in duration-300">
      {/* Header & Stats */}
      <Div className="bg-white p-6 md:p-8 rounded-3xl border border-neutral-200/80 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-6">
        <Div className="space-y-1.5">
          <Div className="flex items-center gap-2">
            <Div className="text-[11px] uppercase tracking-wider font-bold px-2 py-0.5 rounded-md bg-blue-50 text-blue-700 border border-blue-200">
              RAG Vector Database
            </Div>
            <Div className="text-[11px] text-emerald-700 font-semibold bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200 flex items-center gap-1">
              <ZIcon as={CheckCircle2} className="w-3 h-3 text-emerald-600" />
              Synced & Ready
            </Div>
          </Div>
          <T className="text-2xl font-bold text-neutral-900">External Business Knowledge Base</T>
          <Div className="text-xs text-neutral-500 max-w-xl leading-relaxed">
            Upload PDF catalogs, price guides, and manuals. The agent retrieves relevant facts in real-time when
            answering customer inquiries.
          </Div>
        </Div>

        <Div className="flex items-center gap-3">
          <Div className="p-3.5 bg-neutral-50 rounded-2xl border border-neutral-200/80 text-center min-w-[110px]">
            <Div className="text-xl font-bold text-neutral-900 block leading-tight">
              {agent.knowledgeDocs?.length || 0}
            </Div>
            <T className="text-[11px] text-neutral-500">Documents</T>
          </Div>
          <Div className="p-3.5 bg-neutral-50 rounded-2xl border border-neutral-200/80 text-center min-w-[110px]">
            <Div className="text-xl font-bold text-neutral-900 block leading-tight">{totalChunks}</Div>
            <T className="text-[11px] text-neutral-500">Vector Chunks</T>
          </Div>
        </Div>
      </Div>

      <Div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Document Ingestion Form */}
        <Div className="lg:col-span-2 bg-white p-6 rounded-3xl border border-neutral-200/80 shadow-xs space-y-4">
          <Div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-2 border-b border-neutral-100">
            <Div>
              <Div className="text-sm font-bold text-neutral-900 flex items-center gap-2">
                <ZIcon as={FileUp} className="w-4 h-4 text-neutral-800" />
                Upload & Vectorize Document
              </Div>
              <Div className="text-xs text-neutral-500 mt-0.5">
                Ground your agent with policies, price lists, and catalogs.
              </Div>
            </Div>

            {/* Ingestion Mode Toggle */}
            <Div className="flex items-center gap-1 p-1 bg-neutral-100 rounded-xl self-start sm:self-center">
              <Btn
                onPress={() => setIngestMode('upload')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg flex items-center gap-1.5 transition-all cursor-pointer ${ingestMode === 'upload' ? 'bg-white text-neutral-900 shadow-xs' : 'text-neutral-500 hover:text-neutral-900'}`}
              >
                <ZIcon as={HardDrive} className="w-3.5 h-3.5 text-blue-600" />
                <T>From Device</T>
              </Btn>
              <Btn
                onPress={() => setIngestMode('manual')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg flex items-center gap-1.5 transition-all cursor-pointer ${ingestMode === 'manual' ? 'bg-white text-neutral-900 shadow-xs' : 'text-neutral-500 hover:text-neutral-900'}`}
              >
                <ZIcon as={FileText} className="w-3.5 h-3.5" />
                <T>Manual / Presets</T>
              </Btn>
            </Div>
          </Div>

          {/* Hidden file input */}
          <FileInput
            ref={fileInputRef}
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) handleDeviceFileSelect(file);
            }}
          />

          {/* MODE 1: Upload from Personal Device */}
          {ingestMode === 'upload' && (
            <Div className="space-y-4">
              {!selectedFile ? (
                <Div
                  onPress={() => fileInputRef.current?.click()}
                  className={`border-2 border-dashed rounded-2xl p-7 text-center transition-all cursor-pointer ${isDragging ? 'border-blue-500 bg-blue-50/50 ring-4 ring-blue-100' : 'border-neutral-200 hover:border-neutral-400 bg-neutral-50/60 hover:bg-neutral-50'}`}
                >
                  <Div className="flex flex-col items-center justify-center space-y-2.5">
                    <Div className="w-12 h-12 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center border border-blue-100 shadow-2xs">
                      <ZIcon as={FileUp} className="w-6 h-6" />
                    </Div>
                    <Div>
                      <T className="text-xs font-bold text-neutral-900">Select a file from your personal device</T>
                      <Div className="text-[11px] text-neutral-500 mt-0.5">
                        Drag & drop or click to browse files from your computer or phone
                      </Div>
                    </Div>
                    <Div className="flex flex-wrap items-center justify-center gap-1.5 pt-1 text-[10px] text-neutral-500">
                      <Div className="px-2 py-0.5 rounded bg-white border border-neutral-200 font-medium">PDF</Div>
                      <Div className="px-2 py-0.5 rounded bg-white border border-neutral-200 font-medium">TXT</Div>
                      <Div className="px-2 py-0.5 rounded bg-white border border-neutral-200 font-medium">DOCX</Div>
                      <Div className="px-2 py-0.5 rounded bg-white border border-neutral-200 font-medium">CSV</Div>
                      <Div className="px-2 py-0.5 rounded bg-white border border-neutral-200 font-medium">Markdown</Div>
                    </Div>
                    <Btn
                      onPress={(e) => {
                        e.stopPropagation();
                        fileInputRef.current?.click();
                      }}
                      className="mt-1 px-4 py-1.5 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 rounded-xl shadow-xs transition-colors flex items-center gap-1.5 cursor-pointer"
                    >
                      <ZIcon as={HardDrive} className="w-3.5 h-3.5" />
                      <T>Browse Files from Device</T>
                    </Btn>
                  </Div>
                </Div>
              ) : (
                <Div className="rounded-2xl border border-neutral-200 bg-neutral-50/40 p-4 space-y-3.5 animate-in fade-in duration-200">
                  <Div className="flex items-center justify-between gap-3 border-b border-neutral-200 pb-3">
                    <Div className="flex items-center gap-3 min-w-0">
                      <Div className="w-10 h-10 rounded-xl bg-blue-100/70 text-blue-700 flex items-center justify-center shrink-0">
                        {isExtracting ? (
                          <ZIcon as={Loader2} className="w-5 h-5 animate-spin" />
                        ) : (
                          <ZIcon as={FileCheck} className="w-5 h-5" />
                        )}
                      </Div>
                      <Div className="min-w-0">
                        <Div className="flex items-center gap-2">
                          <Div className="text-xs font-bold text-neutral-900 truncate block">{selectedFile.name}</Div>
                          <Div className="text-[10px] font-semibold px-2 py-0.5 rounded bg-neutral-200 text-neutral-700">
                            {extractedResult?.fileSize || `${Math.round(selectedFile.size / 1024)} KB`}
                          </Div>
                        </Div>
                        <Div className="text-[11px] text-emerald-700 font-medium flex items-center gap-1 mt-0.5">
                          <ZIcon as={CheckCircle2} className="w-3 h-3 text-emerald-600 shrink-0" />
                          <T>Ready to index into vector database</T>
                        </Div>
                      </Div>
                    </Div>

                    <Div className="flex items-center gap-2">
                      <Btn
                        onPress={() => fileInputRef.current?.click()}
                        className="text-xs text-neutral-600 hover:text-neutral-900 hover:underline cursor-pointer"
                      >
                        Change
                      </Btn>
                      <Btn
                        onPress={handleResetDeviceDoc}
                        className="p-1 text-neutral-400 hover:text-red-600 rounded-lg cursor-pointer"
                      >
                        <ZIcon as={X} className="w-4 h-4" />
                      </Btn>
                    </Div>
                  </Div>

                  <Div className="space-y-1">
                    <Div className="block text-xs font-semibold text-neutral-700">Document Title</Div>
                    <Input
                      value={docName}
                      onChangeText={(v: string) =>
                        ((e) => setDocName(e.target.value))({
                          target: {
                            value: v,
                          },
                        } as any)
                      }
                      placeholder="e.g. Services_Pricing_Catalog.pdf"
                      className="w-full px-3 py-2 text-xs border border-neutral-300 rounded-xl focus:ring-1 focus:ring-neutral-900 focus:outline-none bg-white"
                    />
                  </Div>

                  <Div className="space-y-1.5">
                    <Div className="flex items-center justify-between">
                      <T className="text-[11px] font-semibold text-neutral-600">
                        Extracted Content ({docContent.length} chars)
                      </T>
                      <Btn
                        onPress={() => setShowEditor(!showEditor)}
                        className="text-[11px] text-blue-600 hover:underline flex items-center gap-1 cursor-pointer"
                      >
                        <T>{showEditor ? 'Collapse editor' : 'Review & Edit extracted text'}</T>
                        {showEditor ? (
                          <ZIcon as={ChevronUp} className="w-3 h-3" />
                        ) : (
                          <ZIcon as={ChevronDown} className="w-3 h-3" />
                        )}
                      </Btn>
                    </Div>

                    {showEditor ? (
                      <Input
                        rows={6}
                        value={docContent}
                        onChangeText={(v: string) =>
                          ((e) => setDocContent(e.target.value))({
                            target: {
                              value: v,
                            },
                          } as any)
                        }
                        className="w-full px-3.5 py-2.5 text-xs border border-neutral-300 rounded-xl focus:ring-1 focus:ring-neutral-900 focus:outline-none bg-white font-sans leading-relaxed"
                        multiline
                      />
                    ) : (
                      <Div className="rounded-xl border border-neutral-200 bg-white p-3 text-xs text-neutral-600 max-h-32 overflow-y-auto leading-relaxed whitespace-pre-wrap">
                        {docContent || 'No text extracted'}
                      </Div>
                    )}
                  </Div>

                  <Div className="flex items-center justify-end gap-2 pt-1">
                    <Btn
                      onPress={handleResetDeviceDoc}
                      className="px-3.5 py-2 text-xs font-semibold text-neutral-600 hover:text-neutral-900 rounded-xl transition-colors cursor-pointer"
                    >
                      Cancel
                    </Btn>
                    <Btn
                      onPress={handleUploadDeviceDoc}
                      disabled={isUploading || isExtracting || !docContent.trim()}
                      className="px-5 py-2 text-xs font-semibold text-white bg-neutral-900 hover:bg-neutral-800 rounded-xl flex items-center gap-1.5 shadow-sm transition-colors cursor-pointer"
                    >
                      <ZIcon as={Upload} className="w-3.5 h-3.5" />
                      <T>{isUploading ? 'Vectorizing...' : 'Index Document to Vector Store'}</T>
                    </Btn>
                  </Div>
                </Div>
              )}
            </Div>
          )}

          {/* MODE 2: Manual Text / Presets */}
          {ingestMode === 'manual' && (
            <Div className="space-y-4">
              {/* Quick Presets */}
              <Div className="space-y-1.5">
                <T className="text-[11px] text-neutral-500 font-medium">Quick Preset Templates:</T>
                <Div className="flex flex-wrap gap-2">
                  <Btn
                    onPress={() =>
                      handleAddSampleDoc({
                        name: 'Shipping & Return Policies.pdf',
                        type: 'pdf',
                        content: `Shipping & Delivery Guidelines:
- Standard shipping takes 3-5 business days and is complimentary on all orders over $75.
- Express overnight shipping is $19.95.
Returns & Exchanges:
- Unopened retail skincare products may be returned within 30 days of purchase for a 100% full refund to original payment method.
- Opened or gently used products can be exchanged for spa store credit within 14 days.`,
                      })
                    }
                    className="px-2.5 py-1 text-[11px] font-medium bg-neutral-100 hover:bg-neutral-200 text-neutral-700 rounded-lg transition-colors cursor-pointer"
                  >
                    + Shipping & Return Policy
                  </Btn>
                  <Btn
                    onPress={() =>
                      handleAddSampleDoc({
                        name: 'VIP Loyalty Program.pdf',
                        type: 'pdf',
                        content: `VIP Club Loyalty Program:
- Monthly membership tier: $89/month.
- Benefits: 1 free 45-minute treatment every month, 20% discount on all retail items, and complimentary priority weekend booking.
- Rollover: Unused monthly credits roll over for up to 90 days.
- Cancellation: Cancel anytime with 48 hours notice before the monthly billing cycle.`,
                      })
                    }
                    className="px-2.5 py-1 text-[11px] font-medium bg-neutral-100 hover:bg-neutral-200 text-neutral-700 rounded-lg transition-colors cursor-pointer"
                  >
                    + VIP Loyalty Program
                  </Btn>
                </Div>
              </Div>

              <Div className="space-y-4 pt-1">
                <Div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <Div className="sm:col-span-2">
                    <Div className="block text-xs font-semibold text-neutral-700 mb-1">Document Title</Div>
                    <Input
                      value={docName}
                      onChangeText={(v: string) =>
                        ((e) => setDocName(e.target.value))({
                          target: {
                            value: v,
                          },
                        } as any)
                      }
                      placeholder="e.g. Services_Pricing_Catalog.pdf"
                      className="w-full px-3 py-2 text-xs border border-neutral-300 rounded-xl focus:ring-1 focus:ring-neutral-900 focus:outline-none"
                    />
                  </Div>

                  <Div>
                    <Div className="block text-xs font-semibold text-neutral-700 mb-1">Format Type</Div>
                    <Select
                      value={docType}
                      onChange={(e) => setDocType(e.target.value as any)}
                      className="w-full px-3 py-2 text-xs border border-neutral-300 rounded-xl focus:ring-1 focus:ring-neutral-900 focus:outline-none"
                    >
                      <Option value="pdf">PDF Document (.pdf)</Option>
                      <Option value="text">Text Knowledge (.txt)</Option>
                      <Option value="faq">FAQ Knowledge Base</Option>
                    </Select>
                  </Div>
                </Div>

                <Div>
                  <Div className="block text-xs font-semibold text-neutral-700 mb-1">Document Text Content</Div>
                  <Input
                    rows={6}
                    value={docContent}
                    onChangeText={(v: string) =>
                      ((e) => setDocContent(e.target.value))({
                        target: {
                          value: v,
                        },
                      } as any)
                    }
                    placeholder="Paste the detailed contents of your document, policies, product catalogs, service menus, or FAQs here..."
                    className="w-full px-3.5 py-2.5 text-xs border border-neutral-300 rounded-xl focus:ring-1 focus:ring-neutral-900 focus:outline-none font-sans leading-relaxed"
                    multiline
                  />
                </Div>

                <Div className="flex items-center justify-between pt-1">
                  <T className="text-[11px] text-neutral-400">
                    Chunked automatically into ~300 character vector units.
                  </T>
                  <Btn
                    disabled={isUploading}
                    className="px-5 py-2.5 text-xs font-semibold text-white bg-neutral-900 hover:bg-neutral-800 rounded-xl flex items-center gap-1.5 shadow-sm transition-colors cursor-pointer"
                    onPress={() =>
                      handleUploadDoc({
                        preventDefault: () => {},
                      } as any)
                    }
                  >
                    <ZIcon as={Upload} className="w-3.5 h-3.5" />
                    <T>{isUploading ? 'Vectorizing...' : 'Index Document to Vector Store'}</T>
                  </Btn>
                </Div>
              </Div>
            </Div>
          )}
        </Div>

        {/* Vector Retrieval Tester */}
        <Div className="bg-white p-6 rounded-3xl border border-neutral-200/80 shadow-xs space-y-4">
          <Div>
            <Div className="text-sm font-bold text-neutral-900 flex items-center gap-2">
              <ZIcon as={Search} className="w-4 h-4 text-blue-600" />
              Semantic Retrieval Test
            </Div>
            <Div className="text-xs text-neutral-500 mt-0.5">
              Simulate customer queries to verify which facts your agent pulls.
            </Div>
          </Div>

          <Div className="space-y-2">
            <Div className="relative">
              <Input
                value={searchQuery}
                onChangeText={(v: string) =>
                  ((e) => setSearchQuery(e.target.value))({
                    target: {
                      value: v,
                    },
                  } as any)
                }
                placeholder="e.g. Do you have free parking?"
                className="w-full px-3 py-2 pr-9 text-xs border border-neutral-300 rounded-xl focus:outline-none focus:ring-1 focus:ring-neutral-900"
              />
              <Btn
                onPress={handleTestSearch}
                className="absolute right-2.5 top-2.5 text-neutral-400 hover:text-neutral-800"
              >
                <ZIcon as={Search} className="w-3.5 h-3.5" />
              </Btn>
            </Div>

            <Btn
              onPress={handleTestSearch}
              className="w-full py-1.5 text-[11px] font-semibold text-neutral-700 bg-neutral-100 hover:bg-neutral-200 rounded-lg transition-colors"
            >
              Test RAG Retrieval
            </Btn>
          </Div>

          {testQueryResult && (
            <Div className="space-y-2 pt-2 border-t border-neutral-100">
              <T className="text-[11px] font-semibold text-neutral-700">Retrieved Facts:</T>
              {testQueryResult.length === 0 ? (
                <T className="text-xs text-neutral-400 italic">No direct vector matches found for this query.</T>
              ) : (
                testQueryResult.map((snippet, idx) => (
                  <Div
                    key={idx}
                    className="p-2.5 bg-blue-50/60 rounded-xl border border-blue-100 text-[11px] text-blue-900 leading-relaxed"
                  >
                    <Div className="font-bold mr-1">Match #{idx + 1}:</Div> {snippet.slice(0, 160)}...
                  </Div>
                ))
              )}
            </Div>
          )}
        </Div>
      </Div>

      {/* Indexed Document List */}
      <Div className="bg-white p-6 rounded-3xl border border-neutral-200/80 shadow-xs space-y-4">
        <Div className="text-sm font-bold text-neutral-900 flex items-center gap-2">
          <ZIcon as={Database} className="w-4 h-4 text-neutral-800" />
          Active Vector Index Documents ({agent.knowledgeDocs?.length || 0})
        </Div>

        {!agent.knowledgeDocs || agent.knowledgeDocs.length === 0 ? (
          <Div className="py-12 text-center text-neutral-400 text-xs">
            No external documents added yet. Add documents above or connect Meta OAuth to auto-train on your Bio!
          </Div>
        ) : (
          <Div className="divide-y divide-neutral-100">
            {agent.knowledgeDocs.map((doc) => (
              <Div
                key={doc.id}
                className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 group"
              >
                <Div className="flex items-start gap-3 min-w-0">
                  <Div className="w-9 h-9 rounded-xl bg-neutral-100 flex items-center justify-center text-neutral-700 shrink-0">
                    <ZIcon as={FileText} className="w-4 h-4" />
                  </Div>
                  <Div className="min-w-0">
                    <T className="text-xs font-bold text-neutral-900 truncate">{doc.name}</T>
                    <Div className="text-[11px] text-neutral-500 mt-0.5">
                      {doc.chunkCount} Vector Chunks · {doc.fileSize || '32 KB'} · Added{' '}
                      {new Date(doc.createdAt).toLocaleDateString()}
                    </Div>
                    <Div className="text-[11px] text-neutral-400 truncate max-w-lg mt-0.5">
                      {doc.content.slice(0, 120)}...
                    </Div>
                  </Div>
                </Div>

                <Div className="flex items-center gap-2 self-end sm:self-center">
                  <Div className="text-[10px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                    Active in RAG
                  </Div>
                  <Btn
                    onPress={() => handleDeleteDoc(doc.id)}
                    className="p-1.5 text-neutral-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                  >
                    <ZIcon as={Trash2} className="w-4 h-4" />
                  </Btn>
                </Div>
              </Div>
            ))}
          </Div>
        )}
      </Div>
    </Div>
  );
};

/* PORT notes:
 * - file input: uses FileInput (phone file picker)
 */
