; Instalator „Schematics by Paker” – NSIS 3, kodowanie UTF-8
Unicode true
ManifestDPIAware true
!define APPNAME "Schematics by Paker"
!define EXE "Schematics by Paker.exe"
!ifndef VERSION
  !define VERSION "0.11.3"
!endif
!ifndef SRCDIR
  !define SRCDIR "dist\win-unpacked"
!endif
!define UNINSTKEY "Software\Microsoft\Windows\CurrentVersion\Uninstall\PakerSchematics"

!ifdef LEGACY ; 32 bity, Windows 7 i nowsze
OutFile "Schematics-Windows7.exe"
InstallDir "$PROGRAMFILES32\Schematics by Paker"
!else
OutFile "Schematics-Setup-${VERSION}.exe"
InstallDir "$PROGRAMFILES64\Schematics by Paker"
!endif
InstallDirRegKey HKLM "${UNINSTKEY}" "InstallLocation"
RequestExecutionLevel admin
SetCompressor /SOLID lzma
SetCompressorDictSize 64
VIProductVersion "${VERSION}.0"
VIAddVersionKey "ProductName" "${APPNAME}"
VIAddVersionKey "FileDescription" "Instalator ${APPNAME}"
VIAddVersionKey "FileVersion" "${VERSION}"
VIAddVersionKey "ProductVersion" "${VERSION}"
VIAddVersionKey "LegalCopyright" "Copyright © 2026 jkusa87-art – licencja GPL v3"
VIAddVersionKey "CompanyName" "PakerSoft"

!include "MUI2.nsh"
!include "x64.nsh"
!include "FileFunc.nsh"
!include "LogicLib.nsh"
!ifdef LEGACY
  !include "WinVer.nsh"
!endif
!include "nsDialogs.nsh"
!include "skroty.nsh"

!define MUI_ICON "icon.ico"
!define MUI_UNICON "icon.ico"
!define MUI_WELCOMEFINISHPAGE_BITMAP "welcome.bmp"
!define MUI_UNWELCOMEFINISHPAGE_BITMAP "welcome.bmp"
!define MUI_HEADERIMAGE
!define MUI_HEADERIMAGE_RIGHT
!define MUI_HEADERIMAGE_BITMAP "header.bmp"
!define MUI_ABORTWARNING
!define MUI_LANGDLL_REGISTRY_ROOT "HKLM"
!define MUI_LANGDLL_REGISTRY_KEY "Software\Paker\Schematics"
!define MUI_LANGDLL_REGISTRY_VALUENAME "InstallerLanguage"

!define MUI_WELCOMEPAGE_TITLE "$(T_WELCOME)"
!ifdef LEGACY
  !define MUI_WELCOMEPAGE_TEXT "$(T_WELCOME_TEXT)$\r$\n$\r$\n$(T_WIN7)"
!else
  !define MUI_WELCOMEPAGE_TEXT "$(T_WELCOME_TEXT)"
!endif

!define MUI_PAGE_CUSTOMFUNCTION_SHOW WelcomeAnimShow
!define MUI_PAGE_CUSTOMFUNCTION_LEAVE WelcomeAnimLeave
!insertmacro MUI_PAGE_WELCOME
Page custom LangPageShow LangPageLeave

; ───── animowany ekran powitalny (4 klatki, kolejność tam i z powrotem) ─────
Var AnimIdx
Var AnimImg
Function WelcomeAnimShow
  InitPluginsDir
  File "/oname=$PLUGINSDIR\wa1.bmp" "welcome-1.bmp"
  File "/oname=$PLUGINSDIR\wa2.bmp" "welcome-2.bmp"
  File "/oname=$PLUGINSDIR\wa3.bmp" "welcome-3.bmp"
  File "/oname=$PLUGINSDIR\wa4.bmp" "welcome-4.bmp"
  StrCpy $AnimIdx 0
  StrCpy $AnimImg ""
  ; Play only when Windows allows client-area animation.
  Push $0
  Push $1
  System::Call 'user32::SystemParametersInfoW(i 0x1042, i 0, *i .r0, i 0)i.r1'
  ${If} $1 != 0
  ${AndIf} $0 != 0
    ${NSD_CreateTimer} WelcomeAnimTick 200
  ${EndIf}
  Pop $1
  Pop $0
FunctionEnd
Function WelcomeAnimTick
  Push $0
  IntOp $AnimIdx $AnimIdx + 1
  ${If} $AnimIdx >= 6
    ${NSD_KillTimer} WelcomeAnimTick
    StrCpy $AnimIdx 0
  ${EndIf}
  ${If} $AnimIdx > 3
    IntOp $0 7 - $AnimIdx
  ${Else}
    IntOp $0 $AnimIdx + 1
  ${EndIf}
  ${If} $AnimImg != ""
    ${NSD_FreeImage} $AnimImg
  ${EndIf}
  ${NSD_SetStretchedImage} $mui.WelcomePage.Image "$PLUGINSDIR\wa$0.bmp" $AnimImg
  Pop $0
FunctionEnd
Function WelcomeAnimLeave
  ${NSD_KillTimer} WelcomeAnimTick
FunctionEnd

!insertmacro MUI_PAGE_LICENSE "license.txt"
!insertmacro MUI_PAGE_DIRECTORY
!insertmacro MUI_PAGE_INSTFILES

!define MUI_FINISHPAGE_TITLE "$(T_FINISH)"
!define MUI_FINISHPAGE_TEXT "$(T_FINISH_TEXT)"
!define MUI_FINISHPAGE_RUN ""
!define MUI_FINISHPAGE_RUN_TEXT "$(T_RUN)"
!define MUI_FINISHPAGE_RUN_FUNCTION RunAsUser
!define MUI_PAGE_CUSTOMFUNCTION_SHOW FinishImgShow
!insertmacro MUI_PAGE_FINISH

!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES

!define LP_FULL
!insertmacro MUI_LANGUAGE "English"
!insertmacro MUI_LANGUAGE "Polish"
!insertmacro MUI_LANGUAGE "German"
!insertmacro MUI_LANGUAGE "French"
!insertmacro MUI_LANGUAGE "Spanish"
!insertmacro MUI_LANGUAGE "Italian"
!insertmacro MUI_LANGUAGE "PortugueseBR"
!insertmacro MUI_LANGUAGE "Dutch"
!insertmacro MUI_LANGUAGE "Czech"
!insertmacro MUI_LANGUAGE "Slovak"
!insertmacro MUI_LANGUAGE "Ukrainian"
!insertmacro MUI_LANGUAGE "Russian"
!insertmacro MUI_LANGUAGE "Turkish"
!insertmacro MUI_LANGUAGE "SimpChinese"
!include "langpage.nsh"
!ifdef LEGACY
  !include "win7.nsh"
!endif
!insertmacro MUI_RESERVEFILE_LANGDLL

LangString APPTITLE ${LANG_POLISH} "Schematy by Paker"
LangString T_WELCOME ${LANG_POLISH} "Schematy by Paker"
LangString T_WELCOME_TEXT ${LANG_POLISH} "Przeglądarka schematów laptopów, datasheetów i płyt boardview (PDF, BRD, BDV, BVR, CAD, ASC, CST, FZ, TVW). Kliknij element na schemacie, a program pokaże go na płycie – i odwrotnie.$\r$\n$\r$\nPliki są czytane lokalnie i nigdzie nie są wysyłane."
LangString T_FINISH_TEXT ${LANG_POLISH} "Schematy by Paker jest zainstalowany.$\r$\n$\r$\nPliki są czytane lokalnie i nigdzie nie są wysyłane."
LangString T_RUN ${LANG_POLISH} "Uruchom Schematy by Paker"
LangString M_SHORTCUT ${LANG_POLISH} "schemat i płyta w jednym oknie"
LangString APPTITLE ${LANG_ENGLISH} "Schematics by Paker"
LangString T_WELCOME ${LANG_ENGLISH} "Schematics by Paker"
LangString T_WELCOME_TEXT ${LANG_ENGLISH} "Viewer for laptop schematics, datasheets and boardview files (PDF, BRD, BDV, BVR, CAD, ASC, CST, FZ, TVW). Click a part in the schematic and the app shows it on the board – and the other way round.$\r$\n$\r$\nFiles are read locally and never sent anywhere."
LangString T_FINISH_TEXT ${LANG_ENGLISH} "Schematics by Paker is installed.$\r$\n$\r$\nFiles are read locally and never sent anywhere."
LangString T_RUN ${LANG_ENGLISH} "Run Schematics by Paker"
LangString M_SHORTCUT ${LANG_ENGLISH} "schematic and board in one window"
LangString APPTITLE ${LANG_GERMAN} "Schaltpläne by Paker"
LangString T_WELCOME ${LANG_GERMAN} "Schaltpläne by Paker"
LangString T_WELCOME_TEXT ${LANG_GERMAN} "Viewer für Laptop-Schaltpläne, Datenblätter und Boardview-Dateien (PDF, BRD, BDV, BVR, CAD, ASC, CST, FZ, TVW). Klicken Sie im Schaltplan auf ein Bauteil, zeigt das Programm es auf der Platine – und umgekehrt.$\r$\n$\r$\nDateien werden lokal gelesen und nirgendwohin gesendet."
LangString T_FINISH_TEXT ${LANG_GERMAN} "Schaltpläne by Paker wurde installiert.$\r$\n$\r$\nDateien werden lokal gelesen und nirgendwohin gesendet."
LangString T_RUN ${LANG_GERMAN} "Schaltpläne by Paker starten"
LangString M_SHORTCUT ${LANG_GERMAN} "Schaltplan und Platine in einem Fenster"
LangString APPTITLE ${LANG_FRENCH} "Schémas by Paker"
LangString T_WELCOME ${LANG_FRENCH} "Schémas by Paker"
LangString T_WELCOME_TEXT ${LANG_FRENCH} "Visionneuse de schémas de portables, de fiches techniques et de fichiers boardview (PDF, BRD, BDV, BVR, CAD, ASC, CST, FZ, TVW). Cliquez sur un composant du schéma, le programme le montre sur la carte – et inversement.$\r$\n$\r$\nLes fichiers sont lus localement et jamais envoyés."
LangString T_FINISH_TEXT ${LANG_FRENCH} "Schémas by Paker est installé.$\r$\n$\r$\nLes fichiers sont lus localement et jamais envoyés."
LangString T_RUN ${LANG_FRENCH} "Lancer Schémas by Paker"
LangString M_SHORTCUT ${LANG_FRENCH} "schéma et carte dans une seule fenêtre"
LangString APPTITLE ${LANG_SPANISH} "Esquemas by Paker"
LangString T_WELCOME ${LANG_SPANISH} "Esquemas by Paker"
LangString T_WELCOME_TEXT ${LANG_SPANISH} "Visor de esquemas de portátiles, hojas de datos y archivos boardview (PDF, BRD, BDV, BVR, CAD, ASC, CST, FZ, TVW). Haz clic en un componente del esquema y el programa lo muestra en la placa, y viceversa.$\r$\n$\r$\nLos archivos se leen localmente y no se envían a ninguna parte."
LangString T_FINISH_TEXT ${LANG_SPANISH} "Esquemas by Paker está instalado.$\r$\n$\r$\nLos archivos se leen localmente y no se envían a ninguna parte."
LangString T_RUN ${LANG_SPANISH} "Ejecutar Esquemas by Paker"
LangString M_SHORTCUT ${LANG_SPANISH} "esquema y placa en una sola ventana"
LangString APPTITLE ${LANG_ITALIAN} "Schemi by Paker"
LangString T_WELCOME ${LANG_ITALIAN} "Schemi by Paker"
LangString T_WELCOME_TEXT ${LANG_ITALIAN} "Visualizzatore di schemi di portatili, datasheet e file boardview (PDF, BRD, BDV, BVR, CAD, ASC, CST, FZ, TVW). Fai clic su un componente nello schema e il programma lo mostra sulla scheda, e viceversa.$\r$\n$\r$\nI file vengono letti in locale e non vengono inviati altrove."
LangString T_FINISH_TEXT ${LANG_ITALIAN} "Schemi by Paker è installato.$\r$\n$\r$\nI file vengono letti in locale e non vengono inviati altrove."
LangString T_RUN ${LANG_ITALIAN} "Avvia Schemi by Paker"
LangString M_SHORTCUT ${LANG_ITALIAN} "schema e scheda in un'unica finestra"
LangString APPTITLE ${LANG_PORTUGUESEBR} "Esquemas by Paker"
LangString T_WELCOME ${LANG_PORTUGUESEBR} "Esquemas by Paker"
LangString T_WELCOME_TEXT ${LANG_PORTUGUESEBR} "Visualizador de esquemas de notebooks, datasheets e arquivos boardview (PDF, BRD, BDV, BVR, CAD, ASC, CST, FZ, TVW). Clique em um componente no esquema e o programa o mostra na placa – e vice-versa.$\r$\n$\r$\nOs ficheiros são lidos localmente e nunca são enviados."
LangString T_FINISH_TEXT ${LANG_PORTUGUESEBR} "Esquemas by Paker foi instalado.$\r$\n$\r$\nOs ficheiros são lidos localmente e nunca são enviados."
LangString T_RUN ${LANG_PORTUGUESEBR} "Executar Esquemas by Paker"
LangString M_SHORTCUT ${LANG_PORTUGUESEBR} "esquema e placa em uma só janela"
LangString APPTITLE ${LANG_DUTCH} "Schema's by Paker"
LangString T_WELCOME ${LANG_DUTCH} "Schema's by Paker"
LangString T_WELCOME_TEXT ${LANG_DUTCH} "Viewer voor laptopschema's, datasheets en boardview-bestanden (PDF, BRD, BDV, BVR, CAD, ASC, CST, FZ, TVW). Klik op een onderdeel in het schema en het programma toont het op de printplaat – en omgekeerd.$\r$\n$\r$\nBestanden worden lokaal gelezen en nergens naartoe verstuurd."
LangString T_FINISH_TEXT ${LANG_DUTCH} "Schema's by Paker is geïnstalleerd.$\r$\n$\r$\nBestanden worden lokaal gelezen en nergens naartoe verstuurd."
LangString T_RUN ${LANG_DUTCH} "Schema's by Paker starten"
LangString M_SHORTCUT ${LANG_DUTCH} "schema en printplaat in één venster"
LangString APPTITLE ${LANG_CZECH} "Schémata by Paker"
LangString T_WELCOME ${LANG_CZECH} "Schémata by Paker"
LangString T_WELCOME_TEXT ${LANG_CZECH} "Prohlížeč schémat notebooků, datasheetů a souborů boardview (PDF, BRD, BDV, BVR, CAD, ASC, CST, FZ, TVW). Klikněte na součástku ve schématu a program ji ukáže na desce – a naopak.$\r$\n$\r$\nSoubory se čtou lokálně a nikam se neodesílají."
LangString T_FINISH_TEXT ${LANG_CZECH} "Schémata by Paker je nainstalován.$\r$\n$\r$\nSoubory se čtou lokálně a nikam se neodesílají."
LangString T_RUN ${LANG_CZECH} "Spustit Schémata by Paker"
LangString M_SHORTCUT ${LANG_CZECH} "schéma a deska v jednom okně"
LangString APPTITLE ${LANG_SLOVAK} "Schémy by Paker"
LangString T_WELCOME ${LANG_SLOVAK} "Schémy by Paker"
LangString T_WELCOME_TEXT ${LANG_SLOVAK} "Prehliadač schém notebookov, datasheetov a súborov boardview (PDF, BRD, BDV, BVR, CAD, ASC, CST, FZ, TVW). Kliknite na súčiastku v schéme a program ju ukáže na doske – a naopak.$\r$\n$\r$\nSúbory sa čítajú lokálne a nikam sa neodosielajú."
LangString T_FINISH_TEXT ${LANG_SLOVAK} "Schémy by Paker je nainštalovaný.$\r$\n$\r$\nSúbory sa čítajú lokálne a nikam sa neodosielajú."
LangString T_RUN ${LANG_SLOVAK} "Spustiť Schémy by Paker"
LangString M_SHORTCUT ${LANG_SLOVAK} "schéma a doska v jednom okne"
LangString APPTITLE ${LANG_UKRAINIAN} "Схеми by Paker"
LangString T_WELCOME ${LANG_UKRAINIAN} "Схеми by Paker"
LangString T_WELCOME_TEXT ${LANG_UKRAINIAN} "Переглядач схем ноутбуків, даташитів і файлів boardview (PDF, BRD, BDV, BVR, CAD, ASC, CST, FZ, TVW). Натисніть елемент на схемі, і програма покаже його на платі – і навпаки.$\r$\n$\r$\nФайли читаються локально й нікуди не надсилаються."
LangString T_FINISH_TEXT ${LANG_UKRAINIAN} "Схеми by Paker встановлено.$\r$\n$\r$\nФайли читаються локально й нікуди не надсилаються."
LangString T_RUN ${LANG_UKRAINIAN} "Запустити Схеми by Paker"
LangString M_SHORTCUT ${LANG_UKRAINIAN} "схема і плата в одному вікні"
LangString APPTITLE ${LANG_RUSSIAN} "Схемы by Paker"
LangString T_WELCOME ${LANG_RUSSIAN} "Схемы by Paker"
LangString T_WELCOME_TEXT ${LANG_RUSSIAN} "Просмотрщик схем ноутбуков, даташитов и файлов boardview (PDF, BRD, BDV, BVR, CAD, ASC, CST, FZ, TVW). Нажмите элемент на схеме, и программа покажет его на плате – и наоборот.$\r$\n$\r$\nФайлы читаются локально и никуда не отправляются."
LangString T_FINISH_TEXT ${LANG_RUSSIAN} "Схемы by Paker установлен.$\r$\n$\r$\nФайлы читаются локально и никуда не отправляются."
LangString T_RUN ${LANG_RUSSIAN} "Запустить Схемы by Paker"
LangString M_SHORTCUT ${LANG_RUSSIAN} "схема и плата в одном окне"
LangString APPTITLE ${LANG_TURKISH} "Şemalar by Paker"
LangString T_WELCOME ${LANG_TURKISH} "Şemalar by Paker"
LangString T_WELCOME_TEXT ${LANG_TURKISH} "Dizüstü bilgisayar şemaları, veri sayfaları ve boardview dosyaları için görüntüleyici (PDF, BRD, BDV, BVR, CAD, ASC, CST, FZ, TVW). Şemada bir parçaya tıklayın, program onu kartta gösterir – ve tersi.$\r$\n$\r$\nDosyalar yerel olarak okunur ve hiçbir yere gönderilmez."
LangString T_FINISH_TEXT ${LANG_TURKISH} "Şemalar by Paker yüklendi.$\r$\n$\r$\nDosyalar yerel olarak okunur ve hiçbir yere gönderilmez."
LangString T_RUN ${LANG_TURKISH} "Şemalar by Paker uygulamasını çalıştır"
LangString M_SHORTCUT ${LANG_TURKISH} "şema ve kart tek pencerede"
LangString APPTITLE ${LANG_SIMPCHINESE} "原理图 by Paker"
LangString T_WELCOME ${LANG_SIMPCHINESE} "原理图 by Paker"
LangString T_WELCOME_TEXT ${LANG_SIMPCHINESE} "笔记本电脑原理图、数据手册和点位图查看器（PDF, BRD, BDV, BVR, CAD, ASC, CST, FZ, TVW）。在原理图中点击元件，程序会在电路板上显示它，反之亦然。$\r$\n$\r$\n文件仅在本地读取，不会发送到任何地方。"
LangString T_FINISH_TEXT ${LANG_SIMPCHINESE} "原理图 by Paker 已安装。$\r$\n$\r$\n文件仅在本地读取，不会发送到任何地方。"
LangString T_RUN ${LANG_SIMPCHINESE} "运行 原理图 by Paker"
LangString M_SHORTCUT ${LANG_SIMPCHINESE} "原理图与电路板同窗查看"
Name "$(APPTITLE)"
BrandingText "$(APPTITLE) ${VERSION}"
LangString T_FINISH ${LANG_POLISH} "Gotowe"
LangString T_FINISH ${LANG_ENGLISH} "Done"
LangString M_X64 ${LANG_POLISH} "Ten program wymaga 64-bitowego Windows 10 lub 11."
LangString M_X64 ${LANG_ENGLISH} "This program requires 64-bit Windows 10 or 11."

LangString T_FINISH ${LANG_GERMAN} "Fertig"
LangString M_X64 ${LANG_GERMAN} "Dieses Programm benötigt Windows 10 oder 11 (64 Bit)."
LangString T_FINISH ${LANG_FRENCH} "Terminé"
LangString M_X64 ${LANG_FRENCH} "Ce programme nécessite Windows 10 ou 11 en 64 bits."
LangString T_FINISH ${LANG_SPANISH} "Listo"
LangString M_X64 ${LANG_SPANISH} "Este programa requiere Windows 10 u 11 de 64 bits."
LangString T_FINISH ${LANG_ITALIAN} "Fine"
LangString M_X64 ${LANG_ITALIAN} "Questo programma richiede Windows 10 o 11 a 64 bit."
LangString T_FINISH ${LANG_PORTUGUESEBR} "Concluído"
LangString M_X64 ${LANG_PORTUGUESEBR} "Este programa requer Windows 10 ou 11 de 64 bits."
LangString T_FINISH ${LANG_DUTCH} "Klaar"
LangString M_X64 ${LANG_DUTCH} "Dit programma vereist 64-bits Windows 10 of 11."
LangString T_FINISH ${LANG_CZECH} "Hotovo"
LangString M_X64 ${LANG_CZECH} "Tento program vyžaduje 64bitový Windows 10 nebo 11."
LangString T_FINISH ${LANG_SLOVAK} "Hotovo"
LangString M_X64 ${LANG_SLOVAK} "Tento program vyžaduje 64-bitový Windows 10 alebo 11."
LangString T_FINISH ${LANG_UKRAINIAN} "Готово"
LangString M_X64 ${LANG_UKRAINIAN} "Для програми потрібна 64-бітна Windows 10 або 11."
LangString T_FINISH ${LANG_RUSSIAN} "Готово"
LangString M_X64 ${LANG_RUSSIAN} "Для программы нужна 64-разрядная Windows 10 или 11."
LangString T_FINISH ${LANG_TURKISH} "Bitti"
LangString M_X64 ${LANG_TURKISH} "Bu program 64 bit Windows 10 veya 11 gerektirir."
LangString T_FINISH ${LANG_SIMPCHINESE} "完成"
LangString M_X64 ${LANG_SIMPCHINESE} "本程序需要 64 位 Windows 10 或 11。"

; Uruchomienie programu na koncie użytkownika (bez uprawnień administratora) – przez Eksploratora.
Function RunAsUser
  Exec '"$WINDIR\explorer.exe" "$INSTDIR\${EXE}"'
FunctionEnd

Var FinImg
Function FinishImgShow
  InitPluginsDir
  File "/oname=$PLUGINSDIR\fin.bmp" "welcome.bmp"
  ${NSD_SetStretchedImage} $mui.FinishPage.Image "$PLUGINSDIR\fin.bmp" $FinImg
FunctionEnd

Section "Program" SecMain
  SectionIn RO
  SetShellVarContext all
  ; zamknij działającą wersję (aktualizacja)
  nsExec::Exec 'taskkill /im "${EXE}" /f'
  Sleep 400
  ; folder instalacji zawsze kończy się na „Schematics by Paker” – odinstalowanie nie usunie cudzych plików
  ${GetFileName} "$INSTDIR" $0
  ${If} $0 != "Schematics by Paker"
    StrCpy $INSTDIR "$INSTDIR\Schematics by Paker"
  ${EndIf}
!ifdef LEGACY
  !insertmacro PakerInnaKopia "${UNINSTKEY}"
!endif
  SetOutPath "$INSTDIR"
  ; stary interfejs usuwany, by nie zostały nieużywane pliki po aktualizacji
  Delete "$INSTDIR\Uninstall Schematics by Paker.exe"
  Delete "$DESKTOP\Schematics by Paker.lnk"
  File /r /x "*.pdb" "${SRCDIR}\*.*"
  File "license.txt"
  WriteUninstaller "$INSTDIR\Odinstaluj.exe"

  WriteRegStr HKLM "Software\Microsoft\Windows\CurrentVersion\App Paths\${EXE}" "" "$INSTDIR\${EXE}"
  Delete "$SMPROGRAMS\Schematy by Paker.lnk"
  Delete "$SMPROGRAMS\Schematics by Paker.lnk"
  Delete "$SMPROGRAMS\Schaltpläne by Paker.lnk"
  Delete "$SMPROGRAMS\Schémas by Paker.lnk"
  Delete "$SMPROGRAMS\Esquemas by Paker.lnk"
  Delete "$SMPROGRAMS\Schemi by Paker.lnk"
  Delete "$SMPROGRAMS\Schema's by Paker.lnk"
  Delete "$SMPROGRAMS\Schémata by Paker.lnk"
  Delete "$SMPROGRAMS\Schémy by Paker.lnk"
  Delete "$SMPROGRAMS\Схеми by Paker.lnk"
  Delete "$SMPROGRAMS\Схемы by Paker.lnk"
  Delete "$SMPROGRAMS\Şemalar by Paker.lnk"
  Delete "$SMPROGRAMS\原理图 by Paker.lnk"
  CreateShortCut "$SMPROGRAMS\$(APPTITLE).lnk" "$INSTDIR\${EXE}" "" "$INSTDIR\${EXE}" 0 SW_SHOWNORMAL "" "$(M_SHORTCUT)"

  ; „Otwórz za pomocą” – bez przejmowania domyślnych skojarzeń
  WriteRegStr HKLM "Software\Classes\Applications\${EXE}" "FriendlyAppName" "$(APPTITLE)"
  WriteRegStr HKLM "Software\Classes\Applications\${EXE}\shell\open\command" "" '"$INSTDIR\${EXE}" "%1"'
  WriteRegStr HKLM "Software\Classes\Applications\${EXE}\SupportedTypes" ".pdf" ""
  WriteRegStr HKLM "Software\Classes\Applications\${EXE}\SupportedTypes" ".brd" ""
  WriteRegStr HKLM "Software\Classes\Applications\${EXE}\SupportedTypes" ".brd2" ""
  WriteRegStr HKLM "Software\Classes\Applications\${EXE}\SupportedTypes" ".bdv" ""
  WriteRegStr HKLM "Software\Classes\Applications\${EXE}\SupportedTypes" ".bvr" ""
  WriteRegStr HKLM "Software\Classes\Applications\${EXE}\SupportedTypes" ".bv" ""
  WriteRegStr HKLM "Software\Classes\Applications\${EXE}\SupportedTypes" ".asc" ""
  WriteRegStr HKLM "Software\Classes\Applications\${EXE}\SupportedTypes" ".cad" ""
  WriteRegStr HKLM "Software\Classes\Applications\${EXE}\SupportedTypes" ".gcd" ""
  WriteRegStr HKLM "Software\Classes\Applications\${EXE}\SupportedTypes" ".cst" ""
  WriteRegStr HKLM "Software\Classes\Applications\${EXE}\SupportedTypes" ".fz" ""
  WriteRegStr HKLM "Software\Classes\Applications\${EXE}\SupportedTypes" ".cae" ""
  WriteRegStr HKLM "Software\Classes\Applications\${EXE}\SupportedTypes" ".tvw" ""
  WriteRegStr HKLM "Software\Classes\Applications\${EXE}\SupportedTypes" ".zip" ""

  WriteRegStr HKLM "${UNINSTKEY}" "DisplayName" "$(APPTITLE)"
  WriteRegStr HKLM "${UNINSTKEY}" "DisplayIcon" "$INSTDIR\${EXE},0"
  WriteRegStr HKLM "${UNINSTKEY}" "DisplayVersion" "${VERSION}"
  WriteRegStr HKLM "${UNINSTKEY}" "Publisher" "pakersoft.com"
  WriteRegStr HKLM "${UNINSTKEY}" "InstallLocation" "$INSTDIR"
  WriteRegStr HKLM "${UNINSTKEY}" "UninstallString" '"$INSTDIR\Odinstaluj.exe"'
  WriteRegStr HKLM "${UNINSTKEY}" "QuietUninstallString" '"$INSTDIR\Odinstaluj.exe" /S'
  WriteRegDWORD HKLM "${UNINSTKEY}" "NoModify" 1
  WriteRegDWORD HKLM "${UNINSTKEY}" "NoRepair" 1
  ${GetSize} "$INSTDIR" "/S=0K" $0 $1 $2
  WriteRegDWORD HKLM "${UNINSTKEY}" "EstimatedSize" "$0"

  System::Call 'shell32::SHChangeNotify(i 0x08000000, i 0, p 0, p 0)'
SectionEnd

; po cichej aktualizacji z programu (/S /RUN) – uruchom nową wersję na koncie użytkownika
Function .onInstSuccess
  ${GetParameters} $R0
  ClearErrors
  ${GetOptions} $R0 "/RUN" $R1
  ${IfNot} ${Errors}
    Exec '"$WINDIR\explorer.exe" "$INSTDIR\${EXE}"'
  ${EndIf}
FunctionEnd

Function .onInit
  Call LangParse
!ifdef LEGACY
  ${IfNot} ${AtLeastWin7}
    MessageBox MB_ICONSTOP "$(M_WIN7)"
    Abort
  ${EndIf}
  ${If} ${RunningX64} ; ten sam wpis co wydanie 64-bitowe, żeby widział go Menedżer
    SetRegView 64
  ${EndIf}
!else
  ${IfNot} ${RunningX64}
    MessageBox MB_ICONSTOP "$(M_X64)"
    Abort
  ${EndIf}
  SetRegView 64
!endif
FunctionEnd

Function un.onInit
  !insertmacro MUI_UNGETLANGUAGE
  ${If} ${RunningX64}
    SetRegView 64
  ${EndIf}
FunctionEnd

Section "Uninstall"
  SetShellVarContext all
  nsExec::Exec 'taskkill /im "${EXE}" /f'
  Sleep 300
  DeleteRegKey HKLM "Software\Microsoft\Windows\CurrentVersion\App Paths\${EXE}"
  DeleteRegKey HKLM "Software\Classes\Applications\${EXE}"
  DeleteRegKey HKLM "Software\Paker\Schematics"
  !insertmacro PakerUsunSkroty "$INSTDIR\${EXE}" all
  Delete "$SMPROGRAMS\Schematy by Paker.lnk"
  Delete "$SMPROGRAMS\Schematics by Paker.lnk"
  Delete "$SMPROGRAMS\Schaltpläne by Paker.lnk"
  Delete "$SMPROGRAMS\Schémas by Paker.lnk"
  Delete "$SMPROGRAMS\Esquemas by Paker.lnk"
  Delete "$SMPROGRAMS\Schemi by Paker.lnk"
  Delete "$SMPROGRAMS\Schema's by Paker.lnk"
  Delete "$SMPROGRAMS\Schémata by Paker.lnk"
  Delete "$SMPROGRAMS\Schémy by Paker.lnk"
  Delete "$SMPROGRAMS\Схеми by Paker.lnk"
  Delete "$SMPROGRAMS\Схемы by Paker.lnk"
  Delete "$SMPROGRAMS\Şemalar by Paker.lnk"
  Delete "$SMPROGRAMS\原理图 by Paker.lnk"
  !include "uninstall-files.nsh"
  Delete "$INSTDIR\license.txt"
  Delete "$INSTDIR\Odinstaluj.exe"
  RMDir "$INSTDIR"
  DeleteRegKey HKLM "${UNINSTKEY}"
  System::Call 'shell32::SHChangeNotify(i 0x08000000, i 0, p 0, p 0)'
SectionEnd
