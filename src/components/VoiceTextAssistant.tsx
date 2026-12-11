import React, { useEffect, useRef, useState } from 'react';
import { Check, Mic, MicOff, Sparkles, Wand2 } from 'lucide-react';
import { useBus } from '../context/BusContext';
import { getLocalISODate } from '../data/seedTrips';
import { getStationById } from '../data/stationsAndPricing';
import { ParsedVoiceBooking } from '../types/bus';
import { parseBookingUtterance } from '../utils/localBookingParser';

interface VoiceTextAssistantProps {
  onApplyParsed: (parsed: ParsedVoiceBooking) => void;
  compact?: boolean;
}

interface SpeechRecognitionAlternative {
  transcript: string;
}

interface SpeechRecognitionResult {
  0: SpeechRecognitionAlternative;
  isFinal: boolean;
}

interface SpeechRecognitionEventLike {
  results: ArrayLike<SpeechRecognitionResult>;
}

interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onresult: ((e: SpeechRecognitionEventLike) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

export const VoiceTextAssistant: React.FC<VoiceTextAssistantProps> = ({
  onApplyParsed,
  compact = false,
}) => {
  const { t, language } = useBus();
  const [text, setText] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [speechSupported, setSpeechSupported] = useState(false);
  const [parsed, setParsed] = useState<ParsedVoiceBooking | null>(null);
  const [noMatchMsg, setNoMatchMsg] = useState<string | null>(null);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);

  useEffect(() => {
    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionLike;
      webkitSpeechRecognition?: new () => SpeechRecognitionLike;
    };
    if (win.SpeechRecognition || win.webkitSpeechRecognition) {
      setSpeechSupported(true);
    }
    return () => {
      recognitionRef.current?.stop();
    };
  }, []);

  const handleAnalyze = (sourceText?: string) => {
    const target = (sourceText ?? text).trim();
    if (!target) return;
    const result = parseBookingUtterance(target);
    const hasUseful =
      Boolean(result.originId) ||
      Boolean(result.destinationId) ||
      Boolean(result.passengerPhone) ||
      Boolean(result.passengerName) ||
      Boolean(result.seatCount);

    if (!hasUseful) {
      setParsed(null);
      setNoMatchMsg(t.voiceNoMatch);
      return;
    }
    setNoMatchMsg(null);
    setParsed(result);
  };

  const toggleVoice = () => {
    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
      return;
    }

    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionLike;
      webkitSpeechRecognition?: new () => SpeechRecognitionLike;
    };
    const Ctor = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!Ctor) {
      setSpeechSupported(false);
      return;
    }

    const rec = new Ctor();
    rec.lang = language === 'ar' ? 'ar-EG' : 'en-US';
    rec.interimResults = true;
    rec.continuous = false;

    rec.onresult = (event) => {
      let transcript = '';
      for (let i = 0; i < event.results.length; i++) {
        transcript += event.results[i][0].transcript + ' ';
      }
      const trimmed = transcript.trim();
      setText(trimmed);
      if (event.results[event.results.length - 1]?.isFinal) {
        handleAnalyze(trimmed);
      }
    };

    rec.onerror = () => {
      setIsListening(false);
    };

    rec.onend = () => {
      setIsListening(false);
    };

    recognitionRef.current = rec;
    setIsListening(true);
    rec.start();
  };

  const handleSample = (sample: string) => {
    setText(sample);
    handleAnalyze(sample);
  };

  const getStationLabel = (id: ParsedVoiceBooking['originId']) => {
    if (!id) return '—';
    const st = getStationById(id);
    return language === 'ar' ? st.nameAr : st.nameEn;
  };

  return (
    <div
      className={`bg-white border border-zinc-200 rounded-2xl ${
        compact ? 'p-4' : 'p-5 sm:p-6'
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <div className="flex items-center gap-2">
          <Wand2 className="w-4 h-4 text-yellow-600 shrink-0" />
          <h3 className="text-sm font-bold text-zinc-900">{t.voiceHelperTitle}</h3>
        </div>
        <span className="text-xs font-medium text-zinc-500">{t.voiceHelperBadge}</span>
      </div>

      <div className="flex flex-col sm:flex-row gap-2.5">
        <input
          type="text"
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              handleAnalyze();
            }
          }}
          placeholder={t.voiceHelperPlaceholder}
          className="flex-1 min-h-[44px] px-3.5 py-2.5 rounded-xl border border-zinc-300 bg-zinc-50 text-sm text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:border-zinc-900 focus:bg-white transition-colors"
        />

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={toggleVoice}
            disabled={!speechSupported}
            title={!speechSupported ? t.voiceUnsupported : undefined}
            className={`inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2 rounded-xl border text-xs font-bold whitespace-nowrap shrink-0 transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
              isListening
                ? 'bg-red-600 border-red-600 text-white'
                : 'bg-zinc-100 border-zinc-300 text-zinc-900 hover:bg-zinc-200'
            }`}
          >
            {isListening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
            <span>{isListening ? t.voiceMicStop : t.voiceMicStart}</span>
          </button>

          <button
            type="button"
            onClick={() => handleAnalyze()}
            className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2 rounded-xl bg-zinc-900 text-yellow-400 hover:bg-zinc-800 text-xs font-bold whitespace-nowrap shrink-0 transition-colors cursor-pointer"
          >
            <Sparkles className="w-4 h-4" />
            <span>{t.voiceParseBtn}</span>
          </button>
        </div>
      </div>

      {!speechSupported && (
        <p className="mt-2 text-xs text-zinc-500">{t.voiceUnsupported}</p>
      )}

      {/* Quick Sample Chips */}
      <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
        <span className="font-semibold text-zinc-500">{t.voiceSamplesLabel}</span>
        <button
          type="button"
          onClick={() => handleSample(t.voiceSample1)}
          className="px-2.5 py-1 rounded-lg bg-zinc-100 hover:bg-yellow-100 text-zinc-700 hover:text-zinc-900 font-medium transition-colors cursor-pointer text-start"
        >
          {t.voiceSample1}
        </button>
        <button
          type="button"
          onClick={() => handleSample(t.voiceSample2)}
          className="px-2.5 py-1 rounded-lg bg-zinc-100 hover:bg-yellow-100 text-zinc-700 hover:text-zinc-900 font-medium transition-colors cursor-pointer text-start"
        >
          {t.voiceSample2}
        </button>
      </div>

      {noMatchMsg && (
        <p className="mt-3 text-xs font-semibold text-amber-700 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2">
          {noMatchMsg}
        </p>
      )}

      {parsed && (
        <div className="mt-4 p-4 rounded-xl bg-yellow-50 border border-yellow-300">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
            <h4 className="text-xs font-bold text-zinc-900">{t.voiceExtractedTitle}</h4>
            <button
              type="button"
              onClick={() => {
                onApplyParsed(parsed);
                setParsed(null);
              }}
              className="inline-flex items-center gap-1.5 min-h-[38px] px-3.5 py-1.5 rounded-lg bg-zinc-950 text-yellow-400 hover:bg-zinc-800 text-xs font-bold whitespace-nowrap shrink-0 transition-colors cursor-pointer"
            >
              <Check className="w-3.5 h-3.5" />
              <span>{t.voiceApplyBtn}</span>
            </button>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-xs">
            <div>
              <span className="block text-zinc-500">{t.originLabel}</span>
              <span className="font-bold text-zinc-900">{getStationLabel(parsed.originId)}</span>
            </div>
            <div>
              <span className="block text-zinc-500">{t.destinationLabel}</span>
              <span className="font-bold text-zinc-900">{getStationLabel(parsed.destinationId)}</span>
            </div>
            <div>
              <span className="block text-zinc-500">{t.passengersLabel}</span>
              <span className="font-mono-num font-bold text-zinc-900">
                {parsed.seatCount ?? '—'}
              </span>
            </div>
            <div>
              <span className="block text-zinc-500">{t.passengerNameLabel}</span>
              <span className="font-bold text-zinc-900">{parsed.passengerName ?? '—'}</span>
            </div>
            <div>
              <span className="block text-zinc-500">{t.passengerPhoneLabel}</span>
              <span className="font-mono-num font-bold text-zinc-900">
                {parsed.passengerPhone ?? '—'}
              </span>
            </div>
          </div>
          {parsed.dateOffsetDays !== undefined && (
            <p className="mt-2 text-[11px] font-medium text-zinc-600 font-mono-num">
              {t.dateLabel}: {getLocalISODate(parsed.dateOffsetDays)}
            </p>
          )}
        </div>
      )}
    </div>
  );
};
