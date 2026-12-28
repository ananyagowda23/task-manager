import { useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { EXPO_EASE } from './motion/MotionPrimitives';
import {
  ACHIEVEMENTS,
  COLLECTIBLE_STICKERS,
  MOCHI_ACCESSORIES,
  MOCHI_OUTFITS,
  ROOM_DECORATIONS,
  type AccessoryId,
  type OutfitId,
  type RoomDecorId,
  type StickerId,
} from '../data/homeData';
import { CuteSticker } from './CuteSticker';

interface MochiShopModalProps {
  open: boolean;
  onClose: () => void;
  coins: number;
  happiness: number;
  affection: number;
  ownedAccessories: AccessoryId[];
  equippedAccessory: AccessoryId | null;
  ownedOutfits: OutfitId[];
  equippedOutfit: OutfitId | null;
  ownedDecor: RoomDecorId[];
  activeDecor: RoomDecorId[];
  unlockedAchievements: string[];
  unlockedStickers: StickerId[];
  onBuyOrEquipAccessory: (id: AccessoryId) => void;
  onBuyOrEquipOutfit: (id: OutfitId) => void;
  onBuyOrToggleDecor: (id: RoomDecorId) => void;
}

export function MochiShopModal({
  open,
  onClose,
  coins,
  happiness,
  affection,
  ownedAccessories,
  equippedAccessory,
  ownedOutfits,
  equippedOutfit,
  ownedDecor,
  activeDecor,
  unlockedAchievements,
  unlockedStickers,
  onBuyOrEquipAccessory,
  onBuyOrEquipOutfit,
  onBuyOrToggleDecor,
}: MochiShopModalProps) {
  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#141414]/45"
          onClick={onClose}
          role="dialog"
          aria-modal="true"
          aria-label="Mochi's cozy shelf"
        >
          <motion.div
            initial={{ opacity: 0, y: 18, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.97 }}
            transition={{ duration: 0.3, ease: EXPO_EASE }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[490px] max-h-[85vh] overflow-y-auto rounded-[24px] bg-[#FBF5E6] border-2 border-[#141414] p-5 text-[#141414] space-y-5"
            style={{ boxShadow: '0 14px 36px rgba(20, 20, 20, 0.2)' }}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="font-script font-normal text-[28px] m-0 leading-[1.2]">
                  Mochi’s cozy shelf
                </h2>
                <p className="font-hand text-[18px] m-0 text-[#8a2b63]">
                  gentle rewards · Happiness {happiness}% · ♥ {affection} affection
                </p>
              </div>
              <div className="flex items-center gap-2">
                <span className="font-pixel text-[17px] bg-[#F5D867] rounded-[99px] px-3 py-1 border-2 border-[#141414] whitespace-nowrap">
                  {coins} coins
                </span>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close cozy shelf"
                  className="w-9 h-9 rounded-full bg-[#141414] text-white border-0 flex items-center justify-center shrink-0"
                >
                  ×
                </button>
              </div>
            </div>

            <section className="space-y-2">
              <h3 className="m-0 text-[15px] font-semibold">Accessories</h3>
              <div className="grid grid-cols-2 gap-2">
                {MOCHI_ACCESSORIES.map((item) => {
                  const owned = ownedAccessories.includes(item.id);
                  const equipped = equippedAccessory === item.id;
                  const canAfford = coins >= item.cost;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => onBuyOrEquipAccessory(item.id)}
                      disabled={!owned && !canAfford}
                      className="text-left rounded-[16px] p-3 border-2 border-[#141414] transition-transform hover:-translate-y-[1px] disabled:opacity-55 disabled:cursor-not-allowed"
                      style={{
                        backgroundColor: equipped ? '#F5B8DA' : owned ? '#fff' : '#f4eedf',
                      }}
                    >
                      <span className="block font-semibold text-[14px]">{item.name}</span>
                      <span className="block text-[12px] text-[#141414]/75">{item.note}</span>
                      <span className="block font-pixel text-[14px] mt-1">
                        {equipped ? 'Wearing ✓' : owned ? 'Wear' : `${item.cost} coins`}
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>

            <section className="space-y-2">
              <h3 className="m-0 text-[15px] font-semibold">Outfits (shown on roaming Mochi)</h3>
              <div className="grid grid-cols-3 gap-2">
                {MOCHI_OUTFITS.map((outfit) => {
                  const owned = ownedOutfits.includes(outfit.id);
                  const equipped = equippedOutfit === outfit.id;
                  const canAfford = coins >= outfit.cost;
                  return (
                    <button
                      key={outfit.id}
                      type="button"
                      onClick={() => onBuyOrEquipOutfit(outfit.id)}
                      disabled={!owned && !canAfford}
                      className="text-left rounded-[16px] p-2.5 border-2 border-[#141414] transition-transform hover:-translate-y-[1px] disabled:opacity-55 disabled:cursor-not-allowed"
                      style={{
                        backgroundColor: equipped ? outfit.color : owned ? '#fff' : '#f4eedf',
                      }}
                    >
                      <span className="block font-semibold text-[13px]">{outfit.name}</span>
                      <span className="block text-[11px] text-[#141414]/75">{outfit.note}</span>
                      <span className="block font-pixel text-[13px] mt-1">
                        {equipped ? 'Wearing ✓' : owned ? 'Wear' : `${outfit.cost}c`}
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>

            <section className="space-y-2">
              <h3 className="m-0 text-[15px] font-semibold">Room decorations</h3>
              <div className="grid grid-cols-3 gap-2">
                {ROOM_DECORATIONS.map((decor) => {
                  const owned = ownedDecor.includes(decor.id);
                  const placed = activeDecor.includes(decor.id);
                  const canAfford = coins >= decor.cost;
                  return (
                    <button
                      key={decor.id}
                      type="button"
                      onClick={() => onBuyOrToggleDecor(decor.id)}
                      disabled={!owned && !canAfford}
                      className="text-left rounded-[16px] p-2.5 border-2 border-[#141414] transition-transform hover:-translate-y-[1px] disabled:opacity-55 disabled:cursor-not-allowed"
                      style={{
                        backgroundColor: placed ? '#F5D867' : owned ? '#fff' : '#f4eedf',
                      }}
                    >
                      <span className="block font-semibold text-[13px]">{decor.name}</span>
                      <span className="block text-[11px] text-[#141414]/75">{decor.note}</span>
                      <span className="block font-pixel text-[13px] mt-1">
                        {placed ? 'Placed ✓' : owned ? 'Place' : `${decor.cost}c`}
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>

            <section className="space-y-2">
              <h3 className="m-0 text-[15px] font-semibold">
                Collectible stickers ({unlockedStickers.length}/{COLLECTIBLE_STICKERS.length})
              </h3>
              <div className="grid grid-cols-2 gap-2">
                {COLLECTIBLE_STICKERS.map((sticker) => {
                  const unlocked = unlockedStickers.includes(sticker.id);
                  return (
                    <div
                      key={sticker.id}
                      className="rounded-[14px] p-2.5 flex items-center gap-2 border border-dashed border-[#e07ab5]"
                      style={{
                        backgroundColor: unlocked ? '#fff' : 'rgba(255,255,255,0.45)',
                        opacity: unlocked ? 1 : 0.6,
                      }}
                    >
                      <CuteSticker
                        kind={sticker.id}
                        angle={0}
                        label={`${sticker.name} sticker`}
                      />
                      <div className="min-w-0">
                        <div className="font-semibold text-[13px] truncate">{sticker.name}</div>
                        <div className="text-[11px] text-[#141414]/70">
                          {unlocked ? 'Collected!' : sticker.unlockHint}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            <section className="space-y-2">
              <h3 className="m-0 text-[15px] font-semibold">
                Achievements ({unlockedAchievements.length}/{ACHIEVEMENTS.length})
              </h3>
              <div className="space-y-1.5">
                {ACHIEVEMENTS.map((ach) => {
                  const unlocked = unlockedAchievements.includes(ach.id);
                  return (
                    <div
                      key={ach.id}
                      className="rounded-[12px] px-3 py-2 flex items-center justify-between gap-2"
                      style={{
                        backgroundColor: unlocked ? ach.badgeColor : '#fff',
                        opacity: unlocked ? 1 : 0.58,
                      }}
                    >
                      <div>
                        <div className="font-semibold text-[13px]">{ach.title}</div>
                        <div className="text-[12px] text-[#141414]/80">{ach.description}</div>
                      </div>
                      <span className="font-pixel text-[13px] shrink-0">
                        {unlocked ? '✓' : '···'}
                      </span>
                    </div>
                  );
                })}
              </div>
            </section>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
