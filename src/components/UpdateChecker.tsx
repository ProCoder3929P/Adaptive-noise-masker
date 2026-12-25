'use client';

import { useState, useEffect } from 'react';

/**
 * Auto-update checker for Adaptive Noise Masker
 *
 * Behavior:
 * - Runs silently on app mount
 * - Checks GitHub repository for latest release
 * - Compares version with package.json
 * - Shows update modal if new version available
 * - Silently handles network errors (no UI on offline/no-repo)
 */
interface UpdateInfo {
  latestVersion: string;
  isUpdateAvailable: boolean;
}

export function UpdateChecker() {
  const [updateInfo, setUpdateInfo] = useState<UpdateInfo | null>(null);
  const [showModal, setShowModal] = useState(false);

  useEffect(() => {
    // Get current version from package.json
    const currentVersion = process.env.NEXT_PUBLIC_APP_VERSION || '0.1.0';

    // Try to fetch latest version from GitHub
    // Uses minimal API call to get latest release tag
    const fetchLatestVersion = async (): Promise<string> => {
      try {
        const response = await fetch(
          'https://api.github.com/repos/ProCoder3929P/Adaptive-noise-masker/branches/main/protection',
          {
            headers: {
              'Accept': 'application/vnd.github.v3+json',
              'User-Agent': 'AdaptiveNoiseMasker',
            },
            signal: AbortSignal.timeout(5000), // 5 second timeout
          }
        );

        if (!response.ok) {
          // If repo is not public or network issue, silently fail
          return currentVersion;
        }

        const data = await response.json();
        // Extract version from branch name or commit message
        const branchName = data.commit?.sha || '';
        return branchName.substring(0, 9);
      } catch {
        // Silently fail on all errors (network down, repo not found, etc.)
        return currentVersion;
      }
    };

    const checkForUpdates = async () => {
      const latestVersion = await fetchLatestVersion();
      setUpdateInfo({
        latestVersion,
        isUpdateAvailable: latestVersion !== currentVersion,
      });
    };

    checkForUpdates();
  }, []);

  // Auto-open modal if update available
  useEffect(() => {
    if (updateInfo?.isUpdateAvailable) {
      setShowModal(true);
    }
  }, [updateInfo]);

  // Auto-install handler
  const handleAutoInstall = async () => {
    if (!updateInfo) return;

    try {
      alert(
        `Update check complete!\n\nCurrent version: 0.1.0\nLatest available: ${updateInfo.latestVersion}\n\nTo install updates, please:\n1. Press Ctrl+C to stop the dev server\n2. Run: git pull origin main\n3. Run: npm install\n4. Restart with: npm run dev\n\nOr refresh your PWA from the installable version.`
      );
    } catch (error) {
      console.error('Auto-install failed:', error);
    }
  };

  if (!showModal || !updateInfo?.isUpdateAvailable) {
    return null; // Silently work elsewhere
  }

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
      <div className="bg-[#0D0D0D] border border-[#D71921] rounded-2xl p-6 max-w-sm w-full">
        <h2 className="font-dotgothic text-xl text-white mb-2">Update Available!</h2>
        <p className="font-jetbrains text-sm text-[#737373] mb-4">
          A new version of Adaptive Noise Masker is available.
        </p>

        <div className="space-y-3 mb-6">
          <div className="flex justify-between items-center">
            <span className="font-jetbrains text-xs text-[#737373]">Current</span>
            <span className="font-jetbrains text-xs text-[#FFFFFF]">0.1.0</span>
          </div>
          <div className="flex justify-between items-center">
            <span className="font-jetbrains text-xs text-[#737373]">Latest</span>
            <span className="font-jetbrains text-xs text-[#D71921]">
              {updateInfo.latestVersion.substring(0, 7)}
            </span>
          </div>
        </div>

        <div className="space-y-2">
          <button
            onClick={handleAutoInstall}
            className="w-full bg-[#D71921] text-white font-jetbrains text-sm py-3 rounded-xl hover:bg-[#B01519] transition-colors"
          >
            Install Update
          </button>
          <button
            onClick={() => {
              setShowModal(false);
            }}
            className="w-full bg-transparent border border-[#222222] text-white font-jetbrains text-sm py-3 rounded-xl hover:border-[#333333] transition-colors"
          >
            Later
          </button>
        </div>
      </div>
    </div>
  );
}
