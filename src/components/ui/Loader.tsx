import { motion } from 'motion/react';

export default function Loader() {
  return (
    <div className="fixed inset-0 flex items-center justify-center bg-surface">
      <motion.div
        animate={{ rotate: 360 }}
        transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
        className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full"
      />
    </div>
  );
}
