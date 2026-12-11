import React, { useCallback, useEffect, useRef, useState } from 'react';
import { CheckCircle2, CreditCard, Loader2, RefreshCw, ShieldCheck, Smartphone, X } from 'lucide-react';
import { useBus } from '../context/BusContext';

export interface PaymobSessionData {
  mode: 'iframe' | 'wallet';
  orderId: number;
  merchantOrderId: string;
  amountCents: number;
  iframeUrl?: string;
  redirectUrl?: string | null;
  transactionId?: number;
  pending?: boolean;
  success?: boolean;
  message?: string | null;
}

interface PaymobCheckoutModalProps {
  session: PaymobSessionData;
  amountEgp: number;
  walletPhone?: string;
  onPaymentVerified: (info: { orderId: number; transactionId?: number }) => Promise<void>;
  onCancel: () => void;
}

export const PaymobCheckoutModal: React.FC<PaymobCheckoutModalProps> = ({
  session,
  amountEgp,
  walletPhone,
  onPaymentVerified,
  onCancel,
}) => {
  const { t } = useBus();
  const [isVerifying, setIsVerifying] = useState(false);
  const [isFinalizing, setIsFinalizing] = useState(false);
  const [statusNote, setStatusNote] = useState<string | null>(null);
  const verifiedOnceRef = useRef(false);

  const handleConfirmVerified = useCallback(
    async (txId?: number) => {
      if (verifiedOnceRef.current) return;
      verifiedOnceRef.current = true;
      setIsFinalizing(true);
      try {
        await onPaymentVerified({ orderId: session.orderId, transactionId: txId });
      } finally {
        setIsFinalizing(false);
      }
    },
    [onPaymentVerified, session.orderId]
  );

  const checkOrderStatus = useCallback(
    async (manualTrigger = false) => {
      if (verifiedOnceRef.current) return;
      if (manualTrigger) {
        setIsVerifying(true);
        setStatusNote(null);
      }
      try {
        const res = await fetch(
          `/api/paymob/verify-order?orderId=${encodeURIComponent(String(session.orderId))}`
        );
        if (!res.ok) {
          if (manualTrigger) {
            setStatusNote(t.paymobNotPaidYetMsg);
          }
          return;
        }
        const data = (await res.json()) as {
          paid?: boolean;
          transactionId?: number;
        };
        if (data.paid) {
          await handleConfirmVerified(data.transactionId);
        } else if (manualTrigger) {
          setStatusNote(t.paymobNotPaidYetMsg);
        }
      } catch {
        if (manualTrigger) {
          setStatusNote(t.paymobNotPaidYetMsg);
        }
      } finally {
        if (manualTrigger) {
          setIsVerifying(false);
        }
      }
    },
    [session.orderId, handleConfirmVerified, t.paymobNotPaidYetMsg]
  );

  // If Paymob mobile wallet responded immediately with success=true
  useEffect(() => {
    if (session.mode === 'wallet' && session.success) {
      void handleConfirmVerified(session.transactionId);
    }
  }, [session, handleConfirmVerified]);

  // Listen for iframe callback postMessage & poll Paymob order status every 3.5s
  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      const payload = event.data as {
        type?: string;
        success?: boolean;
        orderId?: string | number;
        transactionId?: string | number;
      } | null;

      if (payload && payload.type === 'PAYMOB_PAYMENT_RESULT' && payload.success) {
        void checkOrderStatus(false);
      }
    };

    window.addEventListener('message', onMessage);
    const interval = window.setInterval(() => {
      void checkOrderStatus(false);
    }, 3500);

    return () => {
      window.removeEventListener('message', onMessage);
      window.clearInterval(interval);
    };
  }, [checkOrderStatus]);

  const frameSrc =
    session.mode === 'iframe' ? session.iframeUrl : session.redirectUrl || undefined;

  return (
    <div
      className="fixed inset-0 z-50 bg-zinc-950/80 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="paymob-modal-title"
    >
      <div className="w-full max-w-2xl bg-white rounded-2xl border border-zinc-200 overflow-hidden shadow-2xl max-h-[94vh] flex flex-col">
        {/* Header */}
        <div className="bg-zinc-950 text-white px-5 py-4 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            {session.mode === 'iframe' ? (
              <CreditCard className="w-5 h-5 text-[#FACC15] shrink-0" />
            ) : (
              <Smartphone className="w-5 h-5 text-[#FACC15] shrink-0" />
            )}
            <div className="min-w-0">
              <h2 id="paymob-modal-title" className="text-sm sm:text-base font-extrabold truncate">
                {t.paymobModalTitle}
              </h2>
              <p className="text-[11px] text-zinc-400 font-mono-num">
                #{session.merchantOrderId} · {amountEgp} {t.egp}
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={isFinalizing}
            onClick={onCancel}
            aria-label={t.closeModal}
            className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
          {isFinalizing ? (
            <div className="py-16 text-center space-y-3">
              <Loader2 className="w-10 h-10 text-[#EAB308] mx-auto animate-spin" />
              <p className="text-sm font-bold text-zinc-900">{t.paymobVerifyingLabel}</p>
            </div>
          ) : (
            <>
              {session.mode === 'wallet' && (
                <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-xs sm:text-sm font-bold text-amber-950 space-y-1.5">
                  <p>{t.paymobWalletWaitingMsg}</p>
                  {walletPhone && (
                    <p className="font-mono-num text-xs text-zinc-800">
                      {t.paymobWalletPhoneLabel}: {walletPhone}
                    </p>
                  )}
                  {session.message && (
                    <p className="text-xs text-zinc-700 font-normal">{session.message}</p>
                  )}
                </div>
              )}

              {frameSrc ? (
                <div className="rounded-xl border border-zinc-200 overflow-hidden bg-zinc-50">
                  <iframe
                    src={frameSrc}
                    title={t.paymobModalTitle}
                    className="w-full h-[460px] sm:h-[520px] border-0"
                    allow="payment"
                  />
                </div>
              ) : (
                <div className="py-10 px-4 text-center rounded-xl bg-zinc-50 border border-zinc-200 space-y-3">
                  <ShieldCheck className="w-10 h-10 text-emerald-600 mx-auto" />
                  <p className="text-sm font-bold text-zinc-900">{t.paymobWalletWaitingMsg}</p>
                </div>
              )}

              {statusNote && (
                <p className="text-xs font-bold text-amber-800 bg-amber-50 border border-amber-200 rounded-xl px-3.5 py-2.5">
                  {statusNote}
                </p>
              )}
            </>
          )}
        </div>

        {/* Footer Controls */}
        <div className="border-t border-zinc-200 bg-zinc-50 px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <button
            type="button"
            disabled={isFinalizing}
            onClick={onCancel}
            className="min-h-[40px] px-4 py-2 rounded-xl border border-zinc-300 bg-white hover:bg-zinc-100 text-xs font-bold text-zinc-700 cursor-pointer"
          >
            {t.paymentCancelAction}
          </button>

          <button
            type="button"
            disabled={isVerifying || isFinalizing}
            onClick={() => checkOrderStatus(true)}
            className="min-h-[40px] inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-[#FACC15] hover:bg-[#EAB308] disabled:opacity-60 text-xs font-extrabold text-zinc-950 cursor-pointer"
          >
            {isVerifying ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
            ) : (
              <RefreshCw className="w-3.5 h-3.5 shrink-0" />
            )}
            <span>{t.paymobVerifyNowBtn}</span>
            <CheckCircle2 className="w-3.5 h-3.5 shrink-0 hidden sm:inline" />
          </button>
        </div>
      </div>
    </div>
  );
};
