export const RecipeMapControls = ({
  isTravelable,
  onBack,
  onDepart,
}: {
  isTravelable: boolean;
  onBack: () => void;
  onDepart: () => void;
}) => (
  <div className="absolute right-5 top-5 z-30 flex gap-2">
    <button
      type="button"
      onClick={onBack}
      className="min-h-10 rounded-full border-[3px] border-[#623716] bg-[#fff0b9] px-5 text-xs font-black text-[#3b2414] shadow-[0_4px_0_#623716]"
    >
      戻る
    </button>
    <button
      type="button"
      disabled={!isTravelable}
      onClick={onDepart}
      className="min-h-10 rounded-full border-[3px] border-[#31582f] bg-[#4f8d55] px-5 text-xs font-black text-[#fff4d4] shadow-[0_4px_0_#31582f] disabled:cursor-not-allowed disabled:opacity-55"
    >
      出発
    </button>
  </div>
);
