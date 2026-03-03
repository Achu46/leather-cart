import { motion } from "framer-motion";

export default function BrandLoader({ label = "Loading", fullPage = false }) {
  const wrapperClass = fullPage
    ? "grid min-h-[50vh] place-items-center"
    : "grid min-h-[220px] place-items-center";

  return (
    <div className={wrapperClass}>
      <div className="glass relative w-full max-w-sm overflow-hidden p-8 text-center shadow-glow">
        <div className="pointer-events-none absolute inset-0 opacity-60">
          <motion.div
            className="absolute -left-16 top-0 h-full w-32 bg-gradient-to-r from-transparent via-brand-200/30 to-transparent"
            animate={{ x: [0, 420] }}
            transition={{ duration: 1.8, repeat: Infinity, ease: "linear" }}
          />
        </div>

        <div className="relative z-10 flex justify-center">
          <div className="relative h-12 w-12">
            <motion.span
              className="absolute inset-0 rounded-full border-4 border-brand-200 dark:border-brand-900/40"
              animate={{ scale: [0.8, 1.15, 0.8], opacity: [0.45, 0.95, 0.45] }}
              transition={{ duration: 1.5, repeat: Infinity, ease: "easeInOut" }}
            />
            <motion.span
              className="absolute inset-2 rounded-full bg-brand-600"
              animate={{ scale: [1, 0.8, 1] }}
              transition={{ duration: 1.2, repeat: Infinity, ease: "easeInOut" }}
            />
          </div>
        </div>

        <p className="mt-4 text-lg font-black">LeatherCraft</p>
        <p className="text-sm text-zinc-500 dark:text-zinc-300">{label}</p>
      </div>
    </div>
  );
}

