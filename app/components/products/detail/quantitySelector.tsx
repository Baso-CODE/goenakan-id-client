"use client";

interface QuantitySelectorProps {
  quantity: number;
  min?: number;
  disabled?: boolean;
  onChange: (qty: number) => void;
}

export function QuantitySelector({
  quantity,
  min = 1,
  disabled = false,
  onChange,
}: QuantitySelectorProps) {
  const decrement = () => {
    if (!disabled && quantity > min) onChange(quantity - 1);
  };

  const increment = () => {
    if (!disabled) onChange(quantity + 1);
  };

  const handleBlur = (e: React.FocusEvent<HTMLInputElement>) => {
    if (disabled) return;
    const val = Number(e.target.value);
    if (!Number.isSafeInteger(val) || val < min) {
      onChange(min);
    }
  };

  return (
    <div className="flex flex-col gap-1.5">
      <p className="text-sm font-medium text-stone-700">Quantity:</p>
      <div className="flex items-center gap-3">
        <button
          onClick={decrement}
          disabled={disabled || quantity <= min}
          className="w-7 h-7 flex items-center justify-center border border-stone-300 rounded-sm text-stone-600 hover:bg-stone-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors text-lg leading-none">
          −
        </button>

        <input
          type="number"
          min={min}
          step={1}
          disabled={disabled}
          value={quantity || ""}
          onChange={(e) => {
            if (disabled) return;
            const val = Number(e.target.value);
            onChange(Number.isSafeInteger(val) ? val : 0);
          }}
          onBlur={handleBlur}
          className="w-12 text-center text-sm font-medium text-stone-800 border-none p-0 focus:ring-0 bg-transparent [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none disabled:text-stone-400 disabled:cursor-not-allowed"
        />

        <button
          onClick={increment}
          disabled={disabled}
          className="w-7 h-7 flex items-center justify-center border border-stone-300 rounded-sm text-stone-600 hover:bg-stone-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors text-lg leading-none">
          +
        </button>
      </div>
    </div>
  );
}
