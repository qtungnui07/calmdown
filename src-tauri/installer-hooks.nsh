; Cove 1.1 upgrades the old Nhịp installation without touching its user data.
; Only obsolete shortcuts belonging to this app are removed.
!macro NSIS_HOOK_PREINSTALL
  Delete "$DESKTOP\\Nhịp.lnk"
  Delete "$SMPROGRAMS\\Nhịp.lnk"
!macroend
