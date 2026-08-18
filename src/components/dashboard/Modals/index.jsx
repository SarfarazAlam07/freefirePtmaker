import React from 'react';
import EditPlayersModal from './EditPlayersModal';
import EditBonusModal from './EditBonusModal';
import BgSettingsModal from './BgSettingsModal';
import ImportModal from './ImportModal';
import CertificateModal from '../../common/CertificateModal';

const Modals = ({
  tournament,
  showImportModal,
  setShowImportModal,
  showBgSettings,
  setShowBgSettings,
  bgImageUrl,
  setBgImageUrl,
  updateTournament,
  tournamentId,
  teamsManagement,
  topTeams,
}) => {
  const {
    editingTeamId,
    setEditingTeamId,
    playerInputText,
    setPlayerInputText,
    editingBonusTeamId,
    setEditingBonusTeamId,
    bonusInputValue,
    setBonusInputValue,
    savePlayers,
    saveBonus,
  } = teamsManagement;

  const [showCertificateModal, setShowCertificateModal] = React.useState(false);

  return (
    <>
      {/* Edit Players Modal */}
      {editingTeamId && (
        <EditPlayersModal
          teamId={editingTeamId}
          teams={tournament.teams}
          playerInputText={playerInputText}
          setPlayerInputText={setPlayerInputText}
          onClose={() => setEditingTeamId(null)}
          onSave={savePlayers}
        />
      )}

      {/* Edit Bonus Modal */}
      {editingBonusTeamId && (
        <EditBonusModal
          teamId={editingBonusTeamId}
          teams={tournament.teams}
          bonusInputValue={bonusInputValue}
          setBonusInputValue={setBonusInputValue}
          onClose={() => setEditingBonusTeamId(null)}
          onSave={saveBonus}
        />
      )}

      {/* Background Settings Modal */}
      {showBgSettings && (
        <BgSettingsModal
          bgImageUrl={bgImageUrl}
          setBgImageUrl={setBgImageUrl}
          onClose={() => setShowBgSettings(false)}
          updateTournament={updateTournament}
          tournamentId={tournamentId}
          tournament={tournament}
        />
      )}

      {/* Import Modal */}
      {showImportModal && <ImportModal onClose={() => setShowImportModal(false)} />}

      {/* Certificate Modal */}
      {showCertificateModal && (
        <CertificateModal
          tournament={tournament}
          topTeams={topTeams}
          onClose={() => setShowCertificateModal(false)}
        />
      )}
    </>
  );
};

export default Modals;