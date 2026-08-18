import React from "react";
import EditPlayersModal from "./EditPlayersModal";
import EditBonusModal from "./EditBonusModal";
import BgSettingsModal from "./BgSettingsModal";
import ImportModal from "./ImportModal";
import CertificateModal from "../../common/CertificateModal";
import { useApp } from "../../../context";

const Modals = () => {
  const {
    showImportModal,
    setShowImportModal,
    showBgSettings,
    setShowBgSettings,
    showCertificateModal,
    setShowCertificateModal,
  } = useApp();

  return (
    <>
      {/* BgSettingsModal - No props needed, uses useApp() internally */}
      {showBgSettings && (
        <BgSettingsModal onClose={() => setShowBgSettings(false)} />
      )}

      {/* Import Modal */}
      {showImportModal && (
        <ImportModal onClose={() => setShowImportModal(false)} />
      )}

      {/* Certificate Modal */}
      {showCertificateModal && (
        <CertificateModal onClose={() => setShowCertificateModal(false)} />
      )}

      {/* Edit Players Modal - uses useApp() internally */}
      <EditPlayersModal />

      {/* Edit Bonus Modal - uses useApp() internally */}
      <EditBonusModal />
    </>
  );
};

export default Modals;
