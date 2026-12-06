"use client";

import * as React from "react";
import { motion } from "framer-motion";
import { useStorePreview } from "@/components/providers/StorePreviewProvider";

interface RevealSectionProps {
  children: React.ReactNode;
  className?: string;
  delay?: number;
}

/**
 * Subtle once-only entrance reveal using Spec 2.5 ease-calm & dur-slow (560ms).
 * Never applied to PourScroll elements (GSAP owns scroll-linked motion).
 */
export function RevealSection({
  children,
  className,
  delay = 0,
}: RevealSectionProps) {
  const { reduceMotion } = useStorePreview();

  if (reduceMotion) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.12 }}
      transition={{
        duration: 0.56,
        delay,
        ease: [0.22, 0.61, 0.36, 1],
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}
