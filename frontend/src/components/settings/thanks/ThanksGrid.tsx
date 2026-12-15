import { motion } from "motion/react";
import type { thanks } from "@/lib/wailsjs/go/models";
import { staggerContainer, staggerItem } from "@/lib/motion";
import SponsorCard from "./SponsorCard";
import SupportCard from "./SupportCard";

interface Props {
  sponsors: thanks.Sponsor[];
  newestFresh: boolean;
  onOpen: (sponsor: thanks.Sponsor) => void;
}

// ThanksGrid 是不启用 3D 时的展示形态：减少动效或需要静态浏览时使用。
export default function ThanksGrid({ sponsors, newestFresh, onOpen }: Props) {
  return (
    <motion.div
      variants={staggerContainer}
      initial="hidden"
      animate="show"
      className="grid grid-cols-2 gap-2.5 xl:grid-cols-3"
    >
      {sponsors.map((sponsor, index) => (
        <motion.div
          key={`${sponsor.date}-${sponsor.name ?? "anonymous"}-${index}`}
          variants={staggerItem}
        >
          <SponsorCard
            sponsor={sponsor}
            fresh={index === 0 && newestFresh}
            onOpen={() => onOpen(sponsor)}
          />
        </motion.div>
      ))}
      <motion.div variants={staggerItem}>
        <SupportCard />
      </motion.div>
    </motion.div>
  );
}
