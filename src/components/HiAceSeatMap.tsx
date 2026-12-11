import React, { useMemo } from 'react';
import { Armchair, Check, DoorOpen, Lock } from 'lucide-react';
import { useBus } from '../context/BusContext';
import { getDisabledSeatSet } from '../data/stationsAndPricing';
import { Booking } from '../types/bus';

interface HiAceSeatMapProps {
  selectedSeats: number[];
  occupiedMap: Map<number, Booking | Booking[]>;
  onToggleSeat: (seatNumber: number) => void;
  getSeatPrice?: (seatNumber: number) => number;
  capacity?: number;
  disabledSeats?: number[];
  maxSelectable?: number;
  embedded?: boolean;
}

const SteeringWheelIcon: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
  <svg
    className={className}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <circle cx="12" cy="12" r="9" />
    <circle cx="12" cy="12" r="2" />
    <path d="M12 14v7" />
    <path d="M10 11 4.5 9" />
    <path d="M14 11 19.5 9" />
  </svg>
);

export const HiAceSeatMap: React.FC<HiAceSeatMapProps> = ({
  selectedSeats,
  occupiedMap,
  onToggleSeat,
  getSeatPrice,
  capacity = 15,
  disabledSeats = [],
  maxSelectable = 15,
  embedded = false,
}) => {
  const { t, language } = useBus();

  const disabledSet = useMemo(
    () => getDisabledSeatSet(capacity, disabledSeats),
    [capacity, disabledSeats]
  );

  const effectiveCapacity = 15 - disabledSet.size;

  const minActiveSeatPrice = useMemo(() => {
    if (!getSeatPrice) return undefined;
    let minPrice: number | undefined;
    for (let s = 1; s <= 15; s++) {
      if (disabledSet.has(s)) continue;
      const p = getSeatPrice(s);
      if (p > 0 && (minPrice === undefined || p < minPrice)) {
        minPrice = p;
      }
    }
    return minPrice;
  }, [getSeatPrice, disabledSet]);

  const currencyShort = language === 'ar' ? 'ج' : 'EGP';

  const renderSeatCell = (seatNum: number) => {
    const isDisabled = disabledSet.has(seatNum);
    if (isDisabled) {
      return (
        <div
          key={`disabled-${seatNum}`}
          aria-hidden="true"
          className="min-h-[68px] sm:min-h-[72px] w-full rounded-xl invisible pointer-events-none"
        />
      );
    }

    const entry = occupiedMap.get(seatNum);
    const primaryBooking = Array.isArray(entry) ? entry[0] : entry;
    const isBooked = Boolean(primaryBooking);
    const isSelected = selectedSeats.includes(seatNum);
    const seatPrice = getSeatPrice ? getSeatPrice(seatNum) : undefined;
    const isPremiumSeat =
      !isBooked &&
      seatPrice !== undefined &&
      minActiveSeatPrice !== undefined &&
      seatPrice > minActiveSeatPrice;

    const handleClick = () => {
      if (isBooked) return;
      if (!isSelected && selectedSeats.length >= maxSelectable && maxSelectable === 1) {
        onToggleSeat(seatNum);
        return;
      }
      onToggleSeat(seatNum);
    };

    let cellStyle =
      'bg-[#FEF9C3] border-2 border-[#FACC15] text-zinc-950 hover:bg-[#FEF08A] cursor-pointer shadow-2xs';
    if (isBooked) {
      cellStyle =
        'bg-[#E5E7EB] border-2 border-[#D1D5DB] text-[#9CA3AF] cursor-not-allowed';
    } else if (isSelected) {
      cellStyle =
        'bg-[#EAB308] border-2 border-zinc-950 text-zinc-950 ring-2 ring-[#FACC15]/60 shadow-sm cursor-pointer';
    }

    return (
      <button
        key={seatNum}
        type="button"
        onClick={handleClick}
        disabled={isBooked}
        aria-label={`${t.seatNumberPrefix} ${seatNum} ${
          isBooked
            ? t.legendBooked
            : isSelected
            ? t.legendSelected
            : t.legendAvailable
        }${seatPrice && !isBooked ? ` ${seatPrice} ${t.egp}` : ''}`}
        title={
          isBooked
            ? `${t.seatNumberPrefix} ${seatNum} · ${t.legendBooked}`
            : seatPrice
            ? `${t.seatNumberPrefix} ${seatNum} · ${seatPrice} ${t.egp}`
            : `${t.seatNumberPrefix} ${seatNum}`
        }
        className={`relative flex flex-col items-center justify-center gap-0.5 min-h-[68px] sm:min-h-[72px] w-full rounded-xl px-1 py-1.5 transition-all duration-150 active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-950 ${cellStyle} ${
          isPremiumSeat && !isSelected ? 'ring-1 ring-[#EAB308]/60' : ''
        }`}
      >
        {isSelected && (
          <span
            aria-hidden="true"
            className="absolute top-1 end-1 w-4 h-4 rounded-full bg-zinc-950 text-[#FACC15] inline-flex items-center justify-center"
          >
            <Check className="w-2.5 h-2.5 stroke-[3]" />
          </span>
        )}

        {isBooked ? (
          <Lock className="w-3.5 h-3.5 text-[#9CA3AF] shrink-0" />
        ) : (
          <Armchair className="w-4 h-4 text-zinc-900 shrink-0" />
        )}

        <span
          className={`font-mono-num text-sm sm:text-base font-extrabold leading-none ${
            isBooked ? 'text-[#9CA3AF]' : 'text-zinc-950'
          }`}
        >
          {seatNum}
        </span>

        <span
          className={`font-mono-num text-[10px] sm:text-[11px] font-bold leading-none ${
            isBooked ? 'text-[#9CA3AF]' : 'text-zinc-900'
          }`}
        >
          {isBooked
            ? t.legendBooked
            : seatPrice !== undefined && seatPrice > 0
            ? `${seatPrice} ${currencyShort}`
            : t.legendAvailable}
        </span>
      </button>
    );
  };

  const renderDriverCell = () => (
    <div
      key="driver-cell"
      className="flex flex-col items-center justify-center gap-1 min-h-[68px] sm:min-h-[72px] w-full rounded-xl bg-[#18181B] border-2 border-[#18181B] text-[#FACC15] shadow-xs px-1 py-1.5"
      aria-label={t.legendDriver}
    >
      <SteeringWheelIcon className="w-5 h-5 text-[#FACC15] shrink-0" />
      <span className="font-mono-num text-xs font-extrabold leading-none text-[#FACC15]">
        D
      </span>
      <span className="text-[10px] font-bold leading-none text-zinc-200">
        {t.legendDriver}
      </span>
    </div>
  );

  const renderAisleCell = (key: string, showAisleDot = false) => (
    <div
      key={key}
      aria-hidden="true"
      className="flex items-center justify-center min-h-[68px] sm:min-h-[72px] w-full select-none"
    >
      {showAisleDot && <span className="w-1.5 h-1.5 rounded-full bg-zinc-300" />}
    </div>
  );

  return (
    <div
      className={
        embedded
          ? 'bg-white border border-zinc-200 rounded-2xl p-4 sm:p-5 space-y-4'
          : 'bg-zinc-50 border border-zinc-200 rounded-2xl p-4 sm:p-5 space-y-4'
      }
    >
      {/* Rounded Color Legend Bar */}
      <div className="bg-zinc-50 border border-zinc-200 rounded-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3 sm:gap-5 text-xs font-extrabold text-zinc-800">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-4 h-4 rounded-md bg-[#FEF9C3] border-2 border-[#FACC15] inline-block shrink-0" />
            <span>{t.legendAvailable}</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-4 h-4 rounded-md bg-[#EAB308] border-2 border-zinc-950 inline-block shrink-0" />
            <span>{t.legendSelected}</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-4 h-4 rounded-md bg-[#E5E7EB] border-2 border-[#D1D5DB] inline-block shrink-0" />
            <span>{t.legendBooked}</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-4 h-4 rounded-md bg-[#18181B] border-2 border-[#18181B] inline-flex items-center justify-center text-[#FACC15] shrink-0">
              <SteeringWheelIcon className="w-2.5 h-2.5" />
            </span>
            <span>{t.legendDriver}</span>
          </span>
        </div>

        <span className="font-mono-num text-xs font-bold text-zinc-600">
          Toyota HiAce · {effectiveCapacity} {language === 'ar' ? 'مقعد' : 'Seats'}
        </span>
      </div>

      {/* Toyota HiAce Vehicle Cabin */}
      <div className="max-w-sm mx-auto bg-white border-2 border-zinc-300 rounded-3xl p-4 sm:p-5 shadow-xs space-y-3">
        {/* Front Windshield */}
        <div className="pb-2.5 border-b-2 border-dashed border-zinc-200 text-center">
          <div className="h-2 w-3/4 mx-auto rounded-full bg-zinc-300 mb-2" />
          <div className="flex items-center justify-between text-[11px] font-bold text-zinc-500 px-1">
            <span>{t.seatFrontWindshield}</span>
            <span className="inline-flex items-center gap-1 text-zinc-700">
              <DoorOpen className="w-3.5 h-3.5 text-[#EAB308]" />
              <span>{t.seatDoor}</span>
            </span>
          </div>
        </div>

        {/* Exact 4-Column x 5-Row Left-to-Right Grid */}
        <div dir="ltr" className="grid grid-cols-4 gap-2 sm:gap-2.5 items-stretch">
          {/* Row 1 (Front): [Driver D] [Empty] [Seat 1] [Seat 2] */}
          {renderDriverCell()}
          {renderAisleCell('row1-empty')}
          {renderSeatCell(1)}
          {renderSeatCell(2)}

          {/* Row 2: [Seat 5] [Seat 4] [Aisle] [Seat 3] */}
          {renderSeatCell(5)}
          {renderSeatCell(4)}
          {renderAisleCell('row2-aisle', true)}
          {renderSeatCell(3)}

          {/* Row 3: [Seat 8] [Seat 7] [Aisle] [Seat 6] */}
          {renderSeatCell(8)}
          {renderSeatCell(7)}
          {renderAisleCell('row3-aisle', true)}
          {renderSeatCell(6)}

          {/* Row 4: [Seat 11] [Seat 10] [Aisle] [Seat 9] */}
          {renderSeatCell(11)}
          {renderSeatCell(10)}
          {renderAisleCell('row4-aisle', true)}
          {renderSeatCell(9)}

          {/* Row 5 (Rear Bench): [Seat 15] [Seat 14] [Seat 13] [Seat 12] */}
          {renderSeatCell(15)}
          {renderSeatCell(14)}
          {renderSeatCell(13)}
          {renderSeatCell(12)}
        </div>

        <p className="pt-2 border-t border-zinc-100 text-center text-[11px] font-bold text-zinc-400">
          {t.seatRearBench}
        </p>
      </div>
    </div>
  );
};
