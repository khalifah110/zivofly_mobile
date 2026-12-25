// Ported from the website: src/components/CustomAgentVoiceSection.tsx
import { Div, T, Btn, Icon as ZIcon } from '@/components/web';
import { Checkbox, FileInput } from '@/components/webExtra';
import React, { useState, useRef, useEffect } from 'react';
import { Mic, Square, Upload, Play, Pause, Trash2, CheckCircle2, ShieldCheck, FileAudio, X } from 'lucide-react-native';
import { toast } from 'sonner-native';
import { CustomVoiceConfig } from '@/shared/types';
interface CustomAgentVoiceSectionProps {
  value?: CustomVoiceConfig;
  onChange: (config: CustomVoiceConfig | undefined) => void;
  compact?: boolean;
}
export const CustomAgentVoiceSection: React.FC<CustomAgentVoiceSectionProps> = ({ value, onChange }) => {
  const [isEnabled, setIsEnabled] = useState<boolean>(() => Boolean(value?.enabled && value?.authorized));
  const [authorized, setAuthorized] = useState<boolean>(() => Boolean(value?.authorized));
  const [showAuthPopup, setShowAuthPopup] = useState<boolean>(false);
  const [activeTab, setActiveTab] = useState<'record' | 'upload'>('record');

  // Audio Recording states
  const [isRecording, setIsRecording] = useState<boolean>(false);
  const [recordingSeconds, setRecordingSeconds] = useState<number>(0);
  const [recordedBlobUrl, setRecordedBlobUrl] = useState<string | null>(value?.audioUrl || null);
  const [recordedFileName, setRecordedFileName] = useState<string | null>(value?.fileName || null);
  const [recordedFileSize, setRecordedFileSize] = useState<string | null>(value?.fileSize || null);
  const [audioDuration, setAudioDuration] = useState<number>(value?.duration || 0);

  // Playback state
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [playbackTime, setPlaybackTime] = useState<number>(0);

  // Refs
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const timerIntervalRef = useRef<number | null>(null);
  const recordingSecondsRef = useRef<number>(0);
  const streamRef = useRef<MediaStream | null>(null);
  const audioPlayerRef = useRef<HTMLAudioElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Sync state if external value changes
  useEffect(() => {
    if (value) {
      setIsEnabled(Boolean(value.enabled && value.authorized));
      setAuthorized(Boolean(value.authorized));
      setRecordedBlobUrl(value.audioUrl || null);
      setRecordedFileName(value.fileName || null);
      setRecordedFileSize(value.fileSize || null);
      setAudioDuration(value.duration || 0);
    } else {
      setIsEnabled(false);
      setAuthorized(false);
      setShowAuthPopup(false);
      setRecordedBlobUrl(null);
      setRecordedFileName(null);
      setRecordedFileSize(null);
      setAudioDuration(0);
    }
  }, [value]);

  // Close authorization popup on Escape key
  useEffect(() => {
    if (!showAuthPopup) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setShowAuthPopup(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [showAuthPopup]);

  // Clean up recording timer and streams on unmount
  useEffect(() => {
    return () => {
      if (timerIntervalRef.current) {
        window.clearInterval(timerIntervalRef.current);
      }
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
      }
      if (audioPlayerRef.current) {
        audioPlayerRef.current.pause();
      }
    };
  }, []);
  const stopActiveRecordingAndPlayback = () => {
    if (timerIntervalRef.current) {
      window.clearInterval(timerIntervalRef.current);
      timerIntervalRef.current = null;
    }
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.onstop = null;
      mediaRecorderRef.current.stop();
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setIsRecording(false);
    if (audioPlayerRef.current && !audioPlayerRef.current.paused) {
      audioPlayerRef.current.pause();
      setIsPlaying(false);
    }
  };
  const handleToggleEnabled = () => {
    if (isEnabled) {
      // Turning OFF
      setIsEnabled(false);
      setShowAuthPopup(false);
      stopActiveRecordingAndPlayback();
      if (recordedBlobUrl) {
        onChange({
          enabled: false,
          authorized,
          audioUrl: recordedBlobUrl,
          fileName: recordedFileName || undefined,
          fileSize: recordedFileSize || undefined,
          duration: audioDuration || undefined,
          sourceType: value?.sourceType || (activeTab === 'record' ? 'recorded' : 'uploaded'),
          updatedAt: new Date().toISOString(),
        });
      } else {
        setAuthorized(false);
        onChange(undefined);
      }
      return;
    }

    // Turning ON: require authorization popup if not yet authorized
    if (!authorized) {
      setShowAuthPopup(true);
      return;
    }
    setIsEnabled(true);
    onChange({
      enabled: true,
      authorized: true,
      audioUrl: recordedBlobUrl || undefined,
      fileName: recordedFileName || undefined,
      fileSize: recordedFileSize || undefined,
      duration: audioDuration || undefined,
      sourceType: value?.sourceType || (activeTab === 'record' ? 'recorded' : 'uploaded'),
      updatedAt: new Date().toISOString(),
    });
  };
  const handleCancelAuthPopup = () => {
    setShowAuthPopup(false);
  };
  const handleAuthorizationChange = (checked: boolean) => {
    if (!checked) return;
    setAuthorized(true);
    setIsEnabled(true);
    setShowAuthPopup(false);
    toast.success('Voice authorization confirmed.');
    onChange({
      enabled: true,
      authorized: true,
      audioUrl: recordedBlobUrl || undefined,
      fileName: recordedFileName || undefined,
      fileSize: recordedFileSize || undefined,
      duration: audioDuration || undefined,
      sourceType: value?.sourceType || (activeTab === 'record' ? 'recorded' : 'uploaded'),
      updatedAt: new Date().toISOString(),
    });
  };

  // --- Audio Recording Flow ---
  const startRecording = async () => {
    if (!authorized) {
      toast.error('Please check the authorization box first to give permission.');
      return;
    }
    try {
      // Stop any existing stream
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
      }
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: true,
      });
      streamRef.current = stream;

      // Select supported mimeType
      const mimeType = MediaRecorder.isTypeSupported('audio/webm')
        ? 'audio/webm'
        : MediaRecorder.isTypeSupported('audio/mp4')
          ? 'audio/mp4'
          : 'audio/ogg';
      const mediaRecorder = new MediaRecorder(stream, {
        mimeType,
      });
      mediaRecorderRef.current = mediaRecorder;
      audioChunksRef.current = [];
      mediaRecorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) {
          audioChunksRef.current.push(e.data);
        }
      };
      mediaRecorder.onstop = () => {
        const audioBlob = new Blob(audioChunksRef.current, {
          type: mimeType,
        });
        const sizeInKb = (audioBlob.size / 1024).toFixed(1) + ' KB';
        const fallbackName = `voice-recording-${new Date().toISOString().slice(0, 10)}.webm`;
        const recordedDuration = recordingSecondsRef.current;

        // Convert blob to DataURL so it persists reliably in front-end state
        const reader = new FileReader();
        reader.onloadend = () => {
          const base64DataUrl = reader.result as string;
          setRecordedBlobUrl(base64DataUrl);
          setRecordedFileName(fallbackName);
          setRecordedFileSize(sizeInKb);
          setAudioDuration(recordedDuration);
          const finalConfig: CustomVoiceConfig = {
            enabled: true,
            authorized: true,
            audioUrl: base64DataUrl,
            fileName: fallbackName,
            fileSize: sizeInKb,
            duration: recordedDuration,
            sourceType: 'recorded',
            updatedAt: new Date().toISOString(),
          };
          onChange(finalConfig);
          toast.success('Voice recording saved successfully!');
        };
        reader.readAsDataURL(audioBlob);

        // Turn off microphone hardware light
        if (streamRef.current) {
          streamRef.current.getTracks().forEach((track) => track.stop());
          streamRef.current = null;
        }
      };
      mediaRecorder.start(250);
      setIsRecording(true);
      setRecordingSeconds(0);
      recordingSecondsRef.current = 0;

      // Start timer
      timerIntervalRef.current = window.setInterval(() => {
        recordingSecondsRef.current += 1;
        setRecordingSeconds(recordingSecondsRef.current);
      }, 1000);
    } catch (err) {
      console.error('Microphone access error:', err);
      toast.error('Could not access microphone. Please allow microphone access or upload an audio file.');
    }
  };
  const stopRecording = () => {
    if (timerIntervalRef.current) {
      window.clearInterval(timerIntervalRef.current);
      timerIntervalRef.current = null;
    }
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
    setIsRecording(false);
  };

  // --- Audio Upload Flow ---
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!authorized) {
      toast.error('Please check the authorization box first to give permission.');
      return;
    }
    const file = e.target.files?.[0];
    if (!file) return;

    // Check size (< 25MB)
    if (file.size > 25 * 1024 * 1024) {
      toast.error('File size exceeds 25MB limit. Please upload a shorter audio sample.');
      return;
    }
    const fileSizeFormatted =
      file.size > 1024 * 1024 ? `${(file.size / (1024 * 1024)).toFixed(1)} MB` : `${(file.size / 1024).toFixed(0)} KB`;
    const reader = new FileReader();
    reader.onload = (event) => {
      const dataUrl = event.target?.result as string;
      setRecordedBlobUrl(dataUrl);
      setRecordedFileName(file.name);
      setRecordedFileSize(fileSizeFormatted);

      // Measure audio duration
      const tempAudio = new Audio(dataUrl);
      tempAudio.onloadedmetadata = () => {
        const dur = Math.round(tempAudio.duration || 0);
        setAudioDuration(dur);
        const newConfig: CustomVoiceConfig = {
          enabled: true,
          authorized: true,
          audioUrl: dataUrl,
          fileName: file.name,
          fileSize: fileSizeFormatted,
          duration: dur,
          sourceType: 'uploaded',
          updatedAt: new Date().toISOString(),
        };
        onChange(newConfig);
        toast.success(`Voice file "${file.name}" uploaded successfully!`);
      };
    };
    reader.readAsDataURL(file);
  };

  // --- Audio Playback Controls ---
  const togglePlayAudio = () => {
    if (!audioPlayerRef.current || !recordedBlobUrl) return;
    if (isPlaying) {
      audioPlayerRef.current.pause();
      setIsPlaying(false);
    } else {
      audioPlayerRef.current
        .play()
        .then(() => {
          setIsPlaying(true);
        })
        .catch((err) => {
          console.error('Audio play error:', err);
          toast.error('Could not play audio preview');
        });
    }
  };
  const handleAudioTimeUpdate = () => {
    if (audioPlayerRef.current) {
      setPlaybackTime(Math.round(audioPlayerRef.current.currentTime));
    }
  };
  const handleAudioEnded = () => {
    setIsPlaying(false);
    setPlaybackTime(0);
  };
  const handleRemoveVoice = () => {
    if (isPlaying && audioPlayerRef.current) {
      audioPlayerRef.current.pause();
    }
    setRecordedBlobUrl(null);
    setRecordedFileName(null);
    setRecordedFileSize(null);
    setAudioDuration(0);
    setIsPlaying(false);
    onChange({
      enabled: isEnabled,
      authorized,
      updatedAt: new Date().toISOString(),
    });
    toast.info('Custom voice removed. Standard synthetic voices will be used.');
  };
  const formatSeconds = (sec: number) => {
    const mins = Math.floor(sec / 60);
    const remainingSecs = sec % 60;
    return `${mins.toString().padStart(2, '0')}:${remainingSecs.toString().padStart(2, '0')}`;
  };
  return (
    <Div className="space-y-2 pt-1">
      {/* Hidden audio element for previews */}
      {recordedBlobUrl && (
        <Div
          ref={audioPlayerRef}
          src={recordedBlobUrl}
          onTimeUpdate={handleAudioTimeUpdate}
          onEnded={handleAudioEnded}
          className="hidden"
        />
      )}

      {/* Main Container / Trigger */}
      <Div className="rounded-2xl border border-border bg-card overflow-hidden shadow-2xs transition-all">
        {/* Header Banner with On/Off Switch */}
        <Div
          onPress={handleToggleEnabled}
          className="p-4 flex items-center justify-between gap-4 cursor-pointer hover:bg-muted/40 transition-colors select-none"
        >
          <Div className="flex items-center gap-3 min-w-0">
            <Div
              className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 transition-colors ${isEnabled ? (recordedBlobUrl && authorized ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400' : 'bg-primary/10 text-primary') : 'bg-muted text-muted-foreground'}`}
            >
              <ZIcon as={Mic} className="w-4 h-4" />
            </Div>

            <Div className="min-w-0">
              <Div className="flex items-center gap-2 flex-wrap">
                <T className="text-xs font-bold text-foreground">Custom Agent Voice</T>
                {isEnabled && recordedBlobUrl && authorized && (
                  <Div className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-500/20">
                    <ZIcon as={CheckCircle2} className="w-3 h-3" />
                    Voice Ready
                  </Div>
                )}
              </Div>
              <Div className="text-[11px] text-muted-foreground mt-0.5">
                Record or upload your voice so the agent speaks with your exact voice on phone calls and voice notes.
              </Div>
            </Div>
          </Div>

          <Btn
            onPress={(e) => {
              e.stopPropagation();
              handleToggleEnabled();
            }}
            className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 ${isEnabled ? 'bg-primary' : 'bg-neutral-300 dark:bg-neutral-700'}`}
          >
            <Div
              className={`pointer-events-none inline-block size-5 transform rounded-full bg-white shadow-md ring-0 transition duration-200 ease-in-out ${isEnabled ? 'translate-x-5' : 'translate-x-0'}`}
            />
          </Btn>
        </Div>

        {/* Collapsible Body (shown only after switch is ON and user checked authorization) */}
        {isEnabled && authorized && (
          <Div className="p-4 pt-3 border-t border-border/80 space-y-4 animate-in fade-in duration-200">
            {/* Switcher: Record vs Upload */}
            <Div className="flex items-center gap-1 p-1 bg-muted rounded-xl">
              <Btn
                onPress={() => setActiveTab('record')}
                className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 px-3 text-xs font-semibold rounded-lg transition-all ${activeTab === 'record' ? 'bg-card text-foreground shadow-xs' : 'text-muted-foreground hover:text-foreground'}`}
              >
                <ZIcon as={Mic} className="w-3.5 h-3.5" />
                <T>Record Your Voice</T>
              </Btn>

              <Btn
                onPress={() => setActiveTab('upload')}
                className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 px-3 text-xs font-semibold rounded-lg transition-all ${activeTab === 'upload' ? 'bg-card text-foreground shadow-xs' : 'text-muted-foreground hover:text-foreground'}`}
              >
                <ZIcon as={Upload} className="w-3.5 h-3.5" />
                <T>Upload Audio File</T>
              </Btn>
            </Div>

            {/* TAB 1: RECORD VOICE */}
            {activeTab === 'record' && (
              <Div className="p-4 rounded-xl border border-border bg-background space-y-4">
                {/* Suggested Reading Script */}
                <Div className="space-y-1 bg-muted/40 p-3 rounded-lg border border-border/60">
                  <Div className="text-[11px] font-semibold text-foreground">
                    <T>Recommended Script to Read (15–30 seconds):</T>
                  </Div>
                  <T className="text-xs text-muted-foreground italic leading-relaxed">
                    “Hello! Thank you for calling today. I am your business concierge, and I am here to help you with
                    bookings, questions, and our services. Feel free to ask me anything!”
                  </T>
                </Div>

                {/* Recording Action / Live Visualizer */}
                <Div className="flex flex-col items-center justify-center py-2 space-y-3">
                  {isRecording ? (
                    <>
                      <Div className="flex items-center gap-2">
                        <Div className="w-3 h-3 rounded-full bg-red-500 animate-ping" />
                        <T className="text-sm font-bold text-red-600 dark:text-red-400 font-mono">
                          Recording: {formatSeconds(recordingSeconds)}
                        </T>
                      </Div>

                      {/* Sound wave equalizer animation */}
                      <Div className="flex items-center gap-1 h-8">
                        {[16, 28, 12, 32, 24, 18, 30, 14, 26, 20].map((h, i) => (
                          <Div
                            key={i}
                            className="w-1 bg-amber-500 rounded-full animate-pulse"
                            style={{
                              height: `${h}px`,
                              animationDuration: `${0.4 + (i % 4) * 0.2}s`,
                            }}
                          />
                        ))}
                      </Div>

                      <Btn
                        onPress={stopRecording}
                        className="px-5 py-2 text-xs font-semibold rounded-xl bg-red-600 hover:bg-red-700 text-white flex items-center gap-2 shadow-xs transition-colors cursor-pointer"
                      >
                        <ZIcon as={Square} className="w-3.5 h-3.5 fill-current" />
                        <T>Stop & Save Recording</T>
                      </Btn>
                    </>
                  ) : (
                    <Div className="flex flex-col items-center gap-2">
                      <Btn
                        onPress={startRecording}
                        className="px-6 py-2.5 text-xs font-semibold rounded-xl bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 text-white flex items-center gap-2 shadow-xs transition-colors cursor-pointer"
                      >
                        <ZIcon as={Mic} className="w-4 h-4" />
                        <T>Start Recording Voice</T>
                      </Btn>
                      <T className="text-[11px] text-muted-foreground">
                        Speak clearly into your device microphone for at least 10–20 seconds.
                      </T>
                    </Div>
                  )}
                </Div>
              </Div>
            )}

            {/* TAB 2: UPLOAD AUDIO */}
            {activeTab === 'upload' && (
              <Div className="p-4 rounded-xl border border-border bg-background space-y-3">
                <FileInput ref={fileInputRef} onChange={handleFileUpload} className="hidden" />

                <Div
                  onPress={() => fileInputRef.current?.click()}
                  className="border-2 border-dashed border-border hover:border-primary/60 rounded-xl p-6 text-center cursor-pointer hover:bg-muted/30 transition-all space-y-2 select-none"
                >
                  <Div className="w-10 h-10 rounded-full bg-primary/10 text-primary mx-auto flex items-center justify-center">
                    <ZIcon as={Upload} className="w-5 h-5" />
                  </Div>
                  <Div>
                    <Div className="text-xs font-semibold text-foreground block">
                      Click to upload or drag and drop voice audio
                    </Div>
                    <Div className="text-[11px] text-muted-foreground mt-0.5">
                      Supported formats: MP3, WAV, M4A, OGG, WEBM (Max 25MB).
                    </Div>
                  </Div>
                  <Div className="inline-block text-[11px] font-medium text-primary hover:underline">
                    Select audio file from your computer
                  </Div>
                </Div>
              </Div>
            )}

            {/* AUDIO PREVIEW & CONTROLS (When audio is ready) */}
            {recordedBlobUrl && (
              <Div className="p-3.5 rounded-xl border border-border bg-card space-y-3">
                <Div className="flex items-center justify-between">
                  <Div className="flex items-center gap-2.5 overflow-hidden">
                    <Div className="w-8 h-8 rounded-lg bg-emerald-500/10 text-emerald-600 flex items-center justify-center shrink-0">
                      <ZIcon as={FileAudio} className="w-4 h-4" />
                    </Div>
                    <Div className="truncate">
                      <Div className="text-xs font-semibold text-foreground block truncate">
                        {recordedFileName || 'Custom Agent Voice'}
                      </Div>
                      <T className="text-[10px] text-muted-foreground">
                        {recordedFileSize ? `${recordedFileSize} • ` : ''}
                        Ready for AI Agent voice synthesis
                      </T>
                    </Div>
                  </Div>

                  {/* Remove Voice button */}
                  <Btn
                    onPress={handleRemoveVoice}
                    className="p-1.5 rounded-lg text-muted-foreground hover:text-red-600 hover:bg-red-500/10 transition-colors"
                  >
                    <ZIcon as={Trash2} className="w-3.5 h-3.5" />
                  </Btn>
                </Div>

                {/* Sleek Mini Audio Player */}
                <Div className="flex items-center gap-3 p-2.5 rounded-lg bg-muted/50 border border-border/60">
                  <Btn
                    onPress={togglePlayAudio}
                    className="w-8 h-8 rounded-full bg-foreground text-background flex items-center justify-center shrink-0 hover:opacity-90 transition-opacity cursor-pointer"
                  >
                    {isPlaying ? (
                      <ZIcon as={Pause} className="w-3.5 h-3.5" />
                    ) : (
                      <ZIcon as={Play} className="w-3.5 h-3.5 ml-0.5" />
                    )}
                  </Btn>

                  <Div className="flex-1 space-y-1">
                    <Div className="flex items-center justify-between text-[11px] text-muted-foreground font-mono">
                      <T>{formatSeconds(playbackTime)}</T>
                      <T>{audioDuration > 0 ? formatSeconds(audioDuration) : 'Preview'}</T>
                    </Div>
                    <Div className="w-full bg-border rounded-full h-1.5 overflow-hidden">
                      <Div
                        className="bg-primary h-1.5 rounded-full transition-all"
                        style={{
                          width:
                            audioDuration > 0
                              ? `${Math.min(100, (playbackTime / audioDuration) * 100)}%`
                              : isPlaying
                                ? '100%'
                                : '0%',
                        }}
                      />
                    </Div>
                  </Div>

                  <Div className="flex items-center gap-1 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 shrink-0">
                    <ZIcon as={CheckCircle2} className="w-3.5 h-3.5" />
                    <T>Ready</T>
                  </Div>
                </Div>
              </Div>
            )}
          </Div>
        )}
      </Div>

      {/* Authorization Popup Modal */}
      {showAuthPopup && (
        <Div
          onPress={handleCancelAuthPopup}
          className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200"
        >
          <Div
            onPress={(e) => e.stopPropagation()}
            className="relative w-full max-w-md rounded-2xl border border-border bg-card p-5 shadow-2xl space-y-4 animate-in zoom-in-95 duration-200"
          >
            {/* Small Cancel 'X' Button at Top Right Corner */}
            <Btn
              onPress={handleCancelAuthPopup}
              className="absolute top-3 right-3 p-1 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer"
            >
              <ZIcon as={X} className="w-4 h-4" />
            </Btn>

            <Div className="flex items-start gap-2.5 pr-7">
              <Div className="w-8 h-8 rounded-xl bg-amber-500/15 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0 mt-0.5">
                <ZIcon as={ShieldCheck} className="w-4 h-4" />
              </Div>
              <Div className="space-y-1">
                <T className="text-sm font-semibold text-foreground">Voice Cloning Authorization & Consent</T>
                <T className="text-[11px] text-muted-foreground leading-relaxed">
                  Under privacy and AI synthesis guidelines, we require explicit authorization before training or
                  synthesizing any individual's voice.
                </T>
              </Div>
            </Div>

            <Div className="flex items-start gap-2.5 p-3.5 rounded-xl border border-amber-500/25 bg-amber-500/5 hover:bg-amber-500/10 transition-colors cursor-pointer select-none">
              <Checkbox
                type="checkbox"
                checked={authorized}
                onChange={(e) => handleAuthorizationChange(e.target.checked)}
                className="mt-0.5 size-4 accent-amber-600 rounded cursor-pointer shrink-0"
              />
              <T className="text-xs font-medium text-foreground leading-snug">
                By clicking this box you giving authorisation that the agent should used your voice.
              </T>
            </Div>
          </Div>
        </Div>
      )}
    </Div>
  );
};

/* PORT notes:
 * - <audio> not supported on phones: left empty
 * - file input: uses FileInput (phone file picker)
 */
