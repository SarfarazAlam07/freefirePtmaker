import React from "react";
import { useTheme } from "../../context/ThemeContext";

const AdBanner = ({ type = "banner" }) => {
  const { theme } = useTheme();
  const isDark = theme === "dark";

  if (type === "banner") {
    return (
      <div
        className={`flex-shrink-0 text-center py-2 text-xs ${isDark ? "bg-gray-800 text-gray-400" : "bg-gray-100 text-gray-600"} border-t border-default`}
      >
        <div className="flex items-center justify-center gap-2">
          <span>📢</span>
          <span>Ad Space – Your Ad Here</span>
          <span className="text-[10px] opacity-60">(Google AdSense)</span>
        </div>
      </div>
    );
  }

  // Interstitial (full-screen) ad – will be shown as a modal
  return null;
};

export default AdBanner;
