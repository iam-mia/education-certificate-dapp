export type Language = "en" | "vi";

export interface Translations {
  common: {
    appName: string;
    footer: string;
    loading: string;
    refresh: string;
    refreshing: string;
    previous: string;
    next: string;
    pageOf: (page: number, totalPages: number) => string;
    showingCount: (shown: number, total: number, unit: string) => string;
    viewDetail: string;
    na: string;
    close: string;
    printReport: string;
  };
  revokeReasons: Record<number, string>;
  nav: {
    home: string;
    verify: string;
    admin: string;
    connectWallet: string;
    connecting: string;
    installMetaMask: string;
    wrongNetwork: (networkName: string) => string;
    switchTo: (networkName: string) => string;
    switching: string;
    requiredNetworkTooltip: (networkName: string, chainId: number) => string;
  };
  walletErrors: {
    notInstalled: string;
    connectRejected: string;
    requestPending: string;
    connectFailed: string;
    switchRejected: string;
    addRejected: string;
    addFailed: (networkName: string) => string;
    switchFailed: (networkName: string) => string;
    wrongNetworkNotice: (current: string, expected: string, chainId: number) => string;
    readRolesFailed: string;
  };
  home: {
    heroTitle: string;
    heroSubtitle: string;
    verifyCta: string;
    adminCta: string;
    feature1Title: string;
    feature1Desc: string;
    feature2Title: string;
    feature2Desc: string;
    feature3Title: string;
    feature3Desc: string;
  };
  dashboard: {
    title: string;
    subtitle: (networkName: string, chainId: number) => string;
    refreshData: string;
    loadingData: string;
    connectionNote: string;
    notConfigured: string;
    rpcFallbackError: string;
    statIssuedTitle: string;
    statIssuedDesc: string;
    statRevokedTitle: string;
    statRevokedDesc: string;
    statActiveTitle: string;
    statActiveDesc: string;
    tabCertificates: string;
    tabEvents: string;
    tabCertificatesHint: string;
    tabEventsHintPrefix: string;
    colCurrentStatus: string;
    colAction: string;
    colCertId: string;
    colIssuer: string;
    colActor: string;
    colLatestUpdate: string;
    colTimeBlock: string;
    colTransaction: string;
    colOperations: string;
    badgeActive: string;
    badgeRevoked: string;
    badgeIssuedAction: string;
    badgeRevokedAction: string;
    replacesPrefix: string;
    issuedAtBlock: (block: number) => string;
    revokedAtBlock: (block: number) => string;
    blockPrefix: (block: number) => string;
    loadingCertificates: string;
    emptyCertificates: string;
    loadingEvents: string;
    emptyEvents: string;
    unitCertificates: string;
    unitEvents: string;
  };
  verify: {
    title: string;
    subtitle: string;
    layer1Label: string;
    certIdPlaceholder: string;
    verifyButton: string;
    checking: string;
    layer2Label: string;
    invalidPdfError: string;
    hashPdfError: string;
    resultHeader: string;
    validFullPrefix: string;
    validFullText: string;
    validLayer1Prefix: string;
    validLayer1TextBefore: string;
    validLayer1Em: string;
    validLayer1TextAfter: string;
    revokedPrefix: string;
    revokedText: string;
    mismatchPrefix: string;
    mismatchText: string;
    notFoundPrefix: string;
    notFoundDefault: string;
    rpcErrorPrefix: string;
    rpcErrorBefore: string;
    rpcErrorAfter: string;
    fieldCertId: string;
    fieldIssuer: string;
    fieldIssueDate: string;
    fieldSha256: string;
    fieldRevokeReason: string;
    fieldReplaces: string;
    contractLabel: string;
    notConfigured: string;
    viewFullDetail: string;
  };
  detail: {
    title: string;
    verifyPdfBtn: string;
    backToVerify: string;
    loading: string;
    rpcErrorPrefix: string;
    notFoundText: string;
    certIdLabel: string;
    badgeRevoked: string;
    badgeActive: string;
    fieldIssuer: string;
    fieldIssueDate: string;
    fieldSha256: string;
    fieldRevocationStatus: string;
    statusActive: string;
    statusRevokedPrefix: string;
    fieldReplaces: string;
    replacesNone: string;
  };
  admin: {
    title: string;
    subtitle: string;
    walletStatusHeader: string;
    connectedWallet: string;
    notConnected: string;
    chainIdLabel: string;
    roleLabel: string;
    roleWrongNetwork: string;
    roleChecking: string;
    roleAdmin: string;
    roleIssuer: string;
    roleNone: string;
    connectMetaMask: string;
    needMetaMask: string;
    refreshRoles: string;
    checkingRoles: string;
    singleHeader: string;
    modeGenerate: string;
    modeUpload: string;
    certIdLabel: string;
    certIdPlaceholder: string;
    issueDateLabel: string;
    studentNameLabel: string;
    studentNamePlaceholder: string;
    courseNameLabel: string;
    courseNamePlaceholder: string;
    uploadPdfLabel: string;
    replacesLabel: string;
    replacesHint: string;
    replacesPlaceholder: string;
    submitGenerateBtn: string;
    submitUploadBtn: string;
    processing: string;
    previewPdfBtn: string;
    needIssuerNote: string;
    redownloadPdfBtn: string;
    openVerifyPage: string;
    batchHeader: string;
    downloadSampleCsv: string;
    batchDescBefore: string;
    batchDescMid: string;
    batchDescAfter: string;
    csvUploadLabel: string;
    batchSubmitBtn: (count: number) => string;
    batchIssuingBtn: string;
    downloadAllPdfs: (count: number) => string;
    csvFileLabel: string;
    csvTotal: (count: number) => string;
    csvValid: (count: number) => string;
    csvError: (count: number) => string;
    csvExceeds: (max: number) => string;
    csvColRow: string;
    csvColCertId: string;
    csvColStudent: string;
    csvColCourse: string;
    csvColDate: string;
    csvColStatus: string;
    csvColHash: string;
    csvStatusPdfReady: string;
    csvStatusReady: string;
    roleHeader: string;
    walletAddressLabel: string;
    grantIssuerBtn: string;
    grantingBtn: string;
    revokeIssuerBtn: string;
    revokingRoleBtn: string;
    needAdminNote: string;
    revokeHeader: string;
    revokeReasonLabel: string;
    revokeBtn: string;
    sendingTx: string;
    needAdminOrIssuerNote: string;
    reissueHeader: string;
    reissueInputLabel: string;
    reissuePlaceholder: string;
    checkBtn: string;
    checkingBtn: string;
    reissueNotFound: string;
    reissueActive: string;
    reissueRevokedMsg: string;
    fillReissueBtn: string;
    // Dynamic feedback & validation messages
    errEnterCertId: string;
    errEnterAllFields: string;
    errSelectExistingPdf: string;
    errInvalidPdfFile: string;
    statusHashingPdf: string;
    statusGeneratingPdf: string;
    statusWaitingMetaMask: string;
    msgPreviewGenerated: (fileName: string) => string;
    msgIssuedGenerated: (certId: string, fileName: string) => string;
    msgIssuedUploaded: (certId: string, fileName: string) => string;
    errCsvEmpty: string;
    errSelectCsvFirst: string;
    errCsvHasErrors: (count: number) => string;
    errCsvLimit: (count: number, max: number) => string;
    progressBatchPdf: (current: number, total: number, certId: string) => string;
    progressBatchTx: (count: number) => string;
    msgBatchSuccess: (count: number) => string;
    errInvalidAddress: string;
    msgRoleGranted: (txShort: string) => string;
    msgRoleRevoked: (txShort: string) => string;
    errEnterRevokeId: string;
    confirmRevoke: (certId: string) => string;
    msgRevokeSuccess: (txShort: string) => string;
    errEnterReissueId: string;
    csvErrMissingId: string;
    csvErrMissingStudent: string;
    csvErrMissingCourse: string;
    csvErrDuplicateId: (line: number) => string;
    txErrCancelled: string;
    txErrCertExists: string;
    txErrHashUsed: string;
    txErrEmptyCertId: string;
    txErrEmptyHash: string;
    txErrReplacedNotFound: string;
    txErrReplacedNotRevoked: string;
    txErrBatchLimit: (max: number) => string;
    txErrAlreadyRevoked: string;
    txErrCertNotFound: string;
    txErrInvalidReason: string;
    txErrUnauthorized: string;
    txErrInsufficientFunds: string;
    txErrNonceMismatch: string;
    txErrRpcOffline: string;
    txErrContractMissing: string;
    txErrDefault: string;
    errNoContractAddress: string;
    errInvalidChainId: string;
    errReadWalletNetwork: string;
    errWrongChain: (actual: number, expected: number) => string;
    errNoContractCode: (address: string, chainId: number) => string;
  };
  hints: {
    errRpcUnreachable: string;
    errContractNotDeployed: string;
    errWebCryptoUnavailable: string;
    verifyClearFile: string;
  };
}

export const translations: Record<Language, Translations> = {
  en: {
    common: {
      appName: "EduCert DApp",
      footer: "Education Certificate Verification DApp — University Group Project",
      loading: "Loading...",
      refresh: "Refresh",
      refreshing: "Loading...",
      previous: "Previous",
      next: "Next",
      pageOf: (page, totalPages) => `Page ${page} / ${totalPages}`,
      showingCount: (shown, total, unit) => `Showing ${shown} of ${total} ${unit}`,
      viewDetail: "View Detail",
      na: "N/A",
      close: "Close",
      printReport: "Print / Save Report",
    },
    revokeReasons: {
      0: "None",
      1: "Incorrect certificate information",
      2: "Academic fraud / misconduct",
      3: "Issued without authorization",
      4: "Other administrative reason",
    },
    nav: {
      home: "Home",
      verify: "Verify Certificate",
      admin: "Admin",
      connectWallet: "Connect Wallet",
      connecting: "Connecting...",
      installMetaMask: "Install MetaMask",
      wrongNetwork: (networkName) => `Wrong Network (${networkName})`,
      switchTo: (networkName) => `Switch to ${networkName}`,
      switching: "Switching...",
      requiredNetworkTooltip: (networkName, chainId) =>
        `Required network: ${networkName} (Chain ID ${chainId})`,
    },
    walletErrors: {
      notInstalled: "MetaMask is not installed. Please install the MetaMask extension to continue.",
      connectRejected: "You rejected the MetaMask connection request.",
      requestPending: "A MetaMask connection request is already pending. Please open MetaMask to approve.",
      connectFailed: "Unable to connect MetaMask wallet.",
      switchRejected: "You cancelled the network switch request in MetaMask.",
      addRejected: "You cancelled adding the new network in MetaMask.",
      addFailed: (networkName) => `Unable to add network ${networkName} to MetaMask.`,
      switchFailed: (networkName) => `Unable to switch to network ${networkName}.`,
      wrongNetworkNotice: (current, expected, chainId) =>
        `Connected wallet network (${current}) does not match required network ${expected} (Chain ID ${chainId}).`,
      readRolesFailed: "Unable to read wallet roles from smart contract.",
    },
    home: {
      heroTitle: "Education Certificate Verification DApp",
      heroSubtitle:
        "A decentralized application for issuing, looking up, and verifying academic certificates on an Ethereum-compatible blockchain.",
      verifyCta: "Verify a Certificate",
      adminCta: "Institution Admin Portal",
      feature1Title: "Admin Issuance",
      feature1Desc:
        "Authorized educational institutions can issue tamper-evident certificates in single or CSV batch mode and revoke invalid records.",
      feature2Title: "Student Ownership",
      feature2Desc:
        "Students receive a PDF certificate with an embedded QR code and unique ID to share with employers without needing a crypto wallet.",
      feature3Title: "Public Verification",
      feature3Desc:
        "Anyone can verify on-chain status and local PDF SHA-256 integrity with zero gas fees and no MetaMask required.",
    },
    dashboard: {
      title: "On-Chain Statistics",
      subtitle: (networkName, chainId) =>
        `Live data read directly from the smart contract on ${networkName} (Chain ID ${chainId})`,
      refreshData: "Refresh Data",
      loadingData: "Loading...",
      connectionNote: "On-Chain Connection Notice:",
      notConfigured:
        "VITE_CONTRACT_ADDRESS is not configured in frontend/.env, so on-chain data cannot be loaded yet.",
      rpcFallbackError:
        "Unable to connect to the blockchain RPC node to load statistics and event history.",
      statIssuedTitle: "Total Issued",
      statIssuedDesc: "Total number of certificates recorded on-chain",
      statRevokedTitle: "Revoked",
      statRevokedDesc: "Certificates revoked on-chain (immutable history preserved)",
      statActiveTitle: "Active",
      statActiveDesc: "Currently valid certificates (Total Issued − Revoked)",
      tabCertificates: "Certificates",
      tabEvents: "Event History (Audit Log)",
      tabCertificatesHint: "Current status of each certificate ID (1 row per certificate)",
      tabEventsHintPrefix: "Immutable event logs",
      colCurrentStatus: "Current Status",
      colAction: "Action (Event)",
      colCertId: "Certificate ID",
      colIssuer: "Issuer",
      colActor: "Actor",
      colLatestUpdate: "Latest Update",
      colTimeBlock: "Time / Block",
      colTransaction: "Transaction",
      colOperations: "Action",
      badgeActive: "Active",
      badgeRevoked: "Revoked",
      badgeIssuedAction: "Issued",
      badgeRevokedAction: "Revoked",
      replacesPrefix: "Replaces:",
      issuedAtBlock: (block) => `Issued at Block #${block}`,
      revokedAtBlock: (block) => `Revoked at Block #${block}`,
      blockPrefix: (block) => `Block #${block}`,
      loadingCertificates: "Loading certificates from blockchain...",
      emptyCertificates: "No certificates have been issued on-chain yet.",
      loadingEvents: "Loading event history from blockchain...",
      emptyEvents: "No issuance or revocation events have been recorded yet.",
      unitCertificates: "certificates",
      unitEvents: "events",
    },
    verify: {
      title: "Verify Certificate",
      subtitle:
        "Two-layer public verification: on-chain status lookup + browser-side PDF SHA-256 check. No wallet required.",
      layer1Label: "Layer 1 — Certificate ID (or scan QR)",
      certIdPlaceholder: "e.g. CERT-2026-001",
      verifyButton: "Verify",
      checking: "Checking...",
      layer2Label: "Layer 2 — PDF File (Optional SHA-256 Check)",
      invalidPdfError: "Please select a valid PDF file.",
      hashPdfError: "Failed to hash PDF file.",
      resultHeader: "Verification Result",
      validFullPrefix: "Verified:",
      validFullText:
        "Certificate is active on-chain and the uploaded PDF matches the registered SHA-256 hash.",
      validLayer1Prefix: "On-chain record is active.",
      validLayer1TextBefore: "Note: PDF file integrity has",
      validLayer1Em: "not",
      validLayer1TextAfter:
        "been checked yet — upload the PDF above to verify its SHA-256 hash.",
      revokedPrefix: "Revoked:",
      revokedText:
        "This certificate has been revoked by the issuing institution and is no longer valid.",
      mismatchPrefix: "Warning (Tampering Detected):",
      mismatchText: "The uploaded PDF does not match the SHA-256 hash stored on-chain.",
      notFoundPrefix: "Not Found:",
      notFoundDefault: "No certificate record exists for this ID.",
      rpcErrorPrefix: "Network / RPC Error:",
      rpcErrorBefore: "Unable to query the blockchain node (",
      rpcErrorAfter: "). Please verify your network connection and contract configuration.",
      fieldCertId: "Certificate ID",
      fieldIssuer: "Issuer Address",
      fieldIssueDate: "Issue Date",
      fieldSha256: "On-Chain SHA-256",
      fieldRevokeReason: "Revocation Reason",
      fieldReplaces: "Replaces Certificate",
      contractLabel: "Contract:",
      notConfigured: "Not configured",
      viewFullDetail: "View Full Detail",
    },
    detail: {
      title: "Certificate Detail",
      verifyPdfBtn: "Verify PDF Integrity",
      backToVerify: "Back to Verify",
      loading: "Loading certificate from blockchain...",
      rpcErrorPrefix: "RPC Error:",
      notFoundText: "No certificate found on-chain for ID",
      certIdLabel: "Certificate ID:",
      badgeRevoked: "REVOKED",
      badgeActive: "ACTIVE ON-CHAIN",
      fieldIssuer: "Issuer Address",
      fieldIssueDate: "Issue Date",
      fieldSha256: "Document SHA-256",
      fieldRevocationStatus: "Revocation Status",
      statusActive: "Active",
      statusRevokedPrefix: "Revoked",
      fieldReplaces: "Replaces Certificate",
      replacesNone: "None (Original issuance)",
    },
    admin: {
      title: "Admin Portal",
      subtitle:
        "Wallet permissions are checked directly against the smart contract; on-chain AccessControl enforces authorization on every transaction.",
      walletStatusHeader: "Wallet Status",
      connectedWallet: "Connected Wallet:",
      notConnected: "Not connected",
      chainIdLabel: "Chain ID:",
      roleLabel: "Role:",
      roleWrongNetwork: "Wrong network — roles unchecked",
      roleChecking: "Checking roles...",
      roleAdmin: "Admin",
      roleIssuer: "Issuer",
      roleNone: "Unauthorized",
      connectMetaMask: "Connect MetaMask",
      needMetaMask: "MetaMask Required",
      refreshRoles: "Refresh Roles",
      checkingRoles: "Checking...",
      singleHeader: "Issue Single Certificate",
      modeGenerate: "Generate PDF + QR",
      modeUpload: "Upload Existing PDF",
      certIdLabel: "Certificate ID",
      certIdPlaceholder: "e.g. CERT-2026-001",
      issueDateLabel: "Issue Date",
      studentNameLabel: "Student Name",
      studentNamePlaceholder: "Nguyen Van A",
      courseNameLabel: "Course / Program",
      courseNamePlaceholder: "Blockchain Engineering",
      uploadPdfLabel: "Select an existing certificate PDF file",
      replacesLabel: "Replaces Certificate ID",
      replacesHint: "(optional, for reissuing a revoked certificate)",
      replacesPlaceholder: "Leave blank for a new issuance",
      submitGenerateBtn: "Generate PDF + QR & Sign MetaMask",
      submitUploadBtn: "Sign MetaMask with Selected PDF",
      processing: "Processing...",
      previewPdfBtn: "Download Sample PDF",
      needIssuerNote: "Connect a wallet with ISSUER_ROLE to issue certificates on-chain.",
      redownloadPdfBtn: "Download PDF Again",
      openVerifyPage: "Open Verify Page",
      batchHeader: "Batch Issue Certificates (CSV Upload)",
      downloadSampleCsv: "Download Sample CSV",
      batchDescBefore: "CSV format:",
      batchDescMid: "(optional issueDate column, max",
      batchDescAfter:
        "certificates per transaction). PDF + QR and SHA-256 are generated locally for each row before calling batchIssueCertificates.",
      csvUploadLabel: "Select student list CSV file",
      batchSubmitBtn: (count) => `Generate PDFs & Sign batchIssueCertificates (${count})`,
      batchIssuingBtn: "Batch issuing...",
      downloadAllPdfs: (count) => `Download All PDFs (${count})`,
      csvFileLabel: "File:",
      csvTotal: (count) => `Total: ${count}`,
      csvValid: (count) => `Valid: ${count}`,
      csvError: (count) => `Errors: ${count}`,
      csvExceeds: (max) => `Exceeds ${max}-row limit`,
      csvColRow: "Row",
      csvColCertId: "Certificate ID",
      csvColStudent: "Student Name",
      csvColCourse: "Course",
      csvColDate: "Issue Date",
      csvColStatus: "Status",
      csvColHash: "PDF / SHA-256",
      csvStatusPdfReady: "PDF Ready",
      csvStatusReady: "Ready",
      roleHeader: "Role Management",
      walletAddressLabel: "Wallet Address",
      grantIssuerBtn: "Grant ISSUER_ROLE",
      grantingBtn: "Granting...",
      revokeIssuerBtn: "Revoke ISSUER_ROLE",
      revokingRoleBtn: "Revoking...",
      needAdminNote: "Only a wallet with DEFAULT_ADMIN_ROLE can manage issuers.",
      revokeHeader: "Revoke Certificate",
      revokeReasonLabel: "Revocation Reason",
      revokeBtn: "Revoke Certificate",
      sendingTx: "Sending transaction...",
      needAdminOrIssuerNote: "Connect an Admin or original Issuer wallet to revoke certificates.",
      reissueHeader: "Reissue Check",
      reissueInputLabel: "Replaces Certificate ID",
      reissuePlaceholder: "Previous certificate ID",
      checkBtn: "Check",
      checkingBtn: "Checking...",
      reissueNotFound: "Certificate not found on-chain.",
      reissueActive: "Certificate exists and is still active; it must be revoked before reissuance.",
      reissueRevokedMsg: "Certificate is revoked and eligible for reissuance. Previous ID:",
      fillReissueBtn: "Fill into Reissue Form",
      errEnterCertId: "Please enter a Certificate ID.",
      errEnterAllFields: "Please enter Certificate ID, Student Name, and Course Name.",
      errSelectExistingPdf: "Please select an existing PDF file to compute its SHA-256 hash first.",
      errInvalidPdfFile: "Please select a valid PDF (.pdf) file.",
      statusHashingPdf: "Computing local SHA-256 hash of PDF...",
      statusGeneratingPdf: "Generating PDF + QR code and computing SHA-256...",
      statusWaitingMetaMask: "Waiting for MetaMask transaction confirmation...",
      msgPreviewGenerated: (fileName) =>
        `Sample PDF generated and downloaded (${fileName}). Review it before signing on-chain.`,
      msgIssuedGenerated: (certId, fileName) =>
        `Successfully issued certificate ${certId} and downloaded PDF (${fileName}).`,
      msgIssuedUploaded: (certId, fileName) =>
        `Successfully issued certificate ${certId} from existing PDF (${fileName}).`,
      errCsvEmpty:
        "CSV file contains no valid rows. Expected columns: certId, studentName, courseName, issueDate.",
      errSelectCsvFirst: "Please select a CSV file first.",
      errCsvHasErrors: (count) =>
        `CSV file has ${count} invalid row(s). Please fix them before signing.`,
      errCsvLimit: (count, max) =>
        `Row count (${count}) exceeds the maximum limit of ${max} certificates per transaction.`,
      progressBatchPdf: (current, total, certId) =>
        `Generating PDF + QR & SHA-256 (${current}/${total}): ${certId}...`,
      progressBatchTx: (count) =>
        `Sending batchIssueCertificates transaction (${count} certificates) via MetaMask...`,
      msgBatchSuccess: (count) =>
        `Successfully batch-issued ${count} certificates in 1 transaction.`,
      errInvalidAddress: "Invalid Ethereum wallet address.",
      msgRoleGranted: (txShort) => `Granted ISSUER_ROLE. Tx: ${txShort}`,
      msgRoleRevoked: (txShort) => `Revoked ISSUER_ROLE. Tx: ${txShort}`,
      errEnterRevokeId: "Please enter the Certificate ID to revoke.",
      confirmRevoke: (certId) =>
        `Are you sure you want to revoke certificate ${certId}? This action cannot be undone.`,
      msgRevokeSuccess: (txShort) => `Certificate revoked successfully. Tx: ${txShort}`,
      errEnterReissueId: "Please enter the previous Certificate ID to check.",
      csvErrMissingId: "Missing Certificate ID",
      csvErrMissingStudent: "Missing Student Name",
      csvErrMissingCourse: "Missing Course Name",
      csvErrDuplicateId: (line) => `Duplicate Certificate ID with row ${line}`,
      txErrCancelled: "You cancelled the transaction in MetaMask.",
      txErrCertExists: "This Certificate ID already exists on-chain.",
      txErrHashUsed: "This PDF's SHA-256 hash has already been registered on-chain.",
      txErrEmptyCertId: "Certificate ID cannot be empty.",
      txErrEmptyHash: "Document hash is invalid.",
      txErrReplacedNotFound: "Replaced certificate ID was not found on-chain.",
      txErrReplacedNotRevoked: "Replaced certificate is not revoked yet and cannot be reissued.",
      txErrBatchLimit: (max) => `Batch size exceeds maximum limit of ${max} certificates.`,
      txErrAlreadyRevoked: "Certificate has already been revoked.",
      txErrCertNotFound: "Certificate not found on-chain.",
      txErrInvalidReason: "Invalid revocation reason code.",
      txErrUnauthorized: "Connected wallet does not have permission for this transaction.",
      txErrInsufficientFunds: "Wallet has insufficient ETH to cover transaction gas fees.",
      txErrNonceMismatch:
        "MetaMask nonce is out of sync with Hardhat Local (after restarting the node). Fix: MetaMask → 3 dots → Settings → Developer tools → Delete activity and nonce data, then retry.",
      txErrRpcOffline:
        "Cannot reach the blockchain RPC node. Please make sure Hardhat Node (or run-local.bat) is running and check your network connection.",
      txErrContractMissing:
        "No EducationCertificate contract found at VITE_CONTRACT_ADDRESS on this network. If you restarted Hardhat Node, run `npm run seed:local` (or `run-local.bat`) again.",
      txErrDefault: "Transaction failed.",
      errNoContractAddress: "VITE_CONTRACT_ADDRESS is not configured.",
      errInvalidChainId: "VITE_CHAIN_ID is invalid.",
      errReadWalletNetwork: "Unable to read network from MetaMask wallet.",
      errWrongChain: (actual, expected) =>
        `Wrong network: wallet is on Chain ID ${actual}, please switch to Chain ID ${expected}.`,
      errNoContractCode: (address, chainId) =>
        `No contract bytecode found at ${address} on Chain ID ${chainId}. Check your contract address config.`,
    },
    hints: {
      errRpcUnreachable:
        "Cannot connect to the blockchain RPC node. Please verify that Hardhat Node (`npx hardhat node` or `run-local.bat`) is running and `VITE_RPC_URL` is correct.",
      errContractNotDeployed:
        "No contract found at the configured address on this network. If Hardhat Node was restarted, re-run `npm run seed:local` (or `run-local.bat`) and restart `npm run dev`.",
      errWebCryptoUnavailable:
        "Browser Web Crypto API requires HTTPS or `http://localhost`. Please open the app via `http://localhost:5173` (or HTTPS) to hash PDF files.",
      verifyClearFile: "Clear PDF",
    },
  },
  vi: {
    common: {
      appName: "EduCert DApp",
      footer: "Hệ thống xác minh chứng chỉ học tập trên Blockchain — Đồ án nhóm",
      loading: "Đang tải...",
      refresh: "Làm mới",
      refreshing: "Đang tải...",
      previous: "Trước",
      next: "Sau",
      pageOf: (page, totalPages) => `Trang ${page} / ${totalPages}`,
      showingCount: (shown, total, unit) => `Hiển thị ${shown} / ${total} ${unit}`,
      viewDetail: "Xem chi tiết",
      na: "N/A",
      close: "Đóng",
      printReport: "In / Lưu biên bản",
    },
    revokeReasons: {
      0: "Không có",
      1: "Sai thông tin trên chứng chỉ",
      2: "Gian lận học thuật / vi phạm",
      3: "Cấp phát không đúng thẩm quyền",
      4: "Lý do hành chính khác",
    },
    nav: {
      home: "Trang chủ",
      verify: "Xác minh chứng chỉ",
      admin: "Quản trị",
      connectWallet: "Kết nối ví",
      connecting: "Đang kết nối...",
      installMetaMask: "Cài đặt MetaMask",
      wrongNetwork: (networkName) => `Sai mạng (${networkName})`,
      switchTo: (networkName) => `Chuyển sang ${networkName}`,
      switching: "Đang chuyển...",
      requiredNetworkTooltip: (networkName, chainId) =>
        `Mạng yêu cầu: ${networkName} (Chain ID ${chainId})`,
    },
    walletErrors: {
      notInstalled: "MetaMask chưa được cài đặt. Vui lòng cài extension MetaMask để tiếp tục.",
      connectRejected: "Bạn đã từ chối yêu cầu kết nối ví MetaMask.",
      requestPending: "Đang có yêu cầu kết nối MetaMask chờ xác nhận. Hãy mở MetaMask để duyệt.",
      connectFailed: "Không thể kết nối ví MetaMask.",
      switchRejected: "Bạn đã hủy yêu cầu chuyển mạng trong MetaMask.",
      addRejected: "Bạn đã hủy yêu cầu thêm mạng mới trong MetaMask.",
      addFailed: (networkName) => `Không thể thêm mạng ${networkName} vào MetaMask.`,
      switchFailed: (networkName) => `Không thể chuyển sang mạng ${networkName}.`,
      wrongNetworkNotice: (current, expected, chainId) =>
        `Mạng ví hiện tại (${current}) không khớp mạng yêu cầu ${expected} (Chain ID ${chainId}).`,
      readRolesFailed: "Không thể đọc vai trò ví từ smart contract.",
    },
    home: {
      heroTitle: "Hệ thống Xác minh Chứng chỉ Học tập trên Blockchain",
      heroSubtitle:
        "Ứng dụng phi tập trung phục vụ cấp phát, tra cứu và xác minh tính toàn vẹn của chứng chỉ học tập trên mạng Blockchain tương thích EVM.",
      verifyCta: "Xác minh chứng chỉ",
      adminCta: "Cổng quản trị nhà trường",
      feature1Title: "Cấp phát & Quản trị",
      feature1Desc:
        "Cơ sở đào tạo được ủy quyền có thể cấp chứng chỉ đơn, cấp lô CSV chống giả mạo và thu hồi bản ghi không còn hợp lệ.",
      feature2Title: "Sinh viên sở hữu PDF",
      feature2Desc:
        "Sinh viên nhận tệp PDF có nhúng mã QR và mã chứng chỉ duy nhất để chia sẻ ngay cho nhà tuyển dụng mà không cần ví crypto.",
      feature3Title: "Xác minh công khai 2 lớp",
      feature3Desc:
        "Bất kỳ ai cũng có thể kiểm tra trạng thái on-chain và đối chiếu SHA-256 tệp PDF cục bộ với 0 phí gas và không cần MetaMask.",
    },
    dashboard: {
      title: "Thống kê On-Chain",
      subtitle: (networkName, chainId) =>
        `Dữ liệu trực tiếp từ smart contract trên mạng ${networkName} (Chain ID ${chainId})`,
      refreshData: "Làm mới dữ liệu",
      loadingData: "Đang tải...",
      connectionNote: "Lưu ý kết nối On-Chain:",
      notConfigured:
        "Chưa cấu hình VITE_CONTRACT_ADDRESS trong frontend/.env nên chưa thể tải dữ liệu on-chain.",
      rpcFallbackError:
        "Không thể kết nối tới blockchain RPC node để tải thống kê và lịch sử sự kiện.",
      statIssuedTitle: "Tổng đã cấp",
      statIssuedDesc: "Tổng số chứng chỉ đã được ghi nhận trên blockchain",
      statRevokedTitle: "Đã thu hồi",
      statRevokedDesc: "Số chứng chỉ đã bị thu hồi (vẫn lưu lịch sử bất biến)",
      statActiveTitle: "Đang hiệu lực",
      statActiveDesc: "Chứng chỉ hợp lệ đang hoạt động (Tổng đã cấp − Đã thu hồi)",
      tabCertificates: "Danh sách chứng chỉ",
      tabEvents: "Lịch sử sự kiện (Audit Log)",
      tabCertificatesHint: "Trạng thái hiện tại của từng mã chứng chỉ (1 dòng / mã)",
      tabEventsHintPrefix: "Nhật ký bất biến",
      colCurrentStatus: "Trạng thái hiện tại",
      colAction: "Hành động (Event)",
      colCertId: "Mã chứng chỉ",
      colIssuer: "Đơn vị cấp",
      colActor: "Người thực hiện",
      colLatestUpdate: "Cập nhật gần nhất",
      colTimeBlock: "Thời gian / Block",
      colTransaction: "Giao dịch",
      colOperations: "Thao tác",
      badgeActive: "Đang hiệu lực",
      badgeRevoked: "Đã thu hồi",
      badgeIssuedAction: "Cấp phát",
      badgeRevokedAction: "Thu hồi",
      replacesPrefix: "Cấp lại thay thế:",
      issuedAtBlock: (block) => `Cấp tại Block #${block}`,
      revokedAtBlock: (block) => `Thu hồi tại Block #${block}`,
      blockPrefix: (block) => `Block #${block}`,
      loadingCertificates: "Đang tải danh sách chứng chỉ từ blockchain...",
      emptyCertificates: "Chưa có chứng chỉ nào được phát hành trên blockchain.",
      loadingEvents: "Đang tải lịch sử sự kiện từ blockchain...",
      emptyEvents: "Chưa có sự kiện cấp phát hoặc thu hồi nào được ghi nhận.",
      unitCertificates: "chứng chỉ",
      unitEvents: "sự kiện",
    },
    verify: {
      title: "Xác minh Chứng chỉ",
      subtitle:
        "Xác minh công khai 2 lớp: tra cứu trạng thái on-chain + đối chiếu SHA-256 tệp PDF cục bộ trên trình duyệt. Không cần ví MetaMask.",
      layer1Label: "Lớp 1 — Mã chứng chỉ (hoặc quét mã QR)",
      certIdPlaceholder: "VD: CERT-2026-001",
      verifyButton: "Xác minh",
      checking: "Đang kiểm tra...",
      layer2Label: "Lớp 2 — Tệp PDF (Tùy chọn kiểm tra SHA-256)",
      invalidPdfError: "Vui lòng chọn tệp PDF (.pdf) hợp lệ.",
      hashPdfError: "Không thể tính mã băm SHA-256 của tệp PDF.",
      resultHeader: "Kết quả xác minh",
      validFullPrefix: "Hợp lệ toàn vẹn:",
      validFullText:
        "Chứng chỉ đang có hiệu lực trên blockchain và tệp PDF tải lên khớp hoàn toàn mã băm SHA-256 đã đăng ký.",
      validLayer1Prefix: "Bản ghi đang hiệu lực trên chuỗi.",
      validLayer1TextBefore: "Lưu ý: Tính toàn vẹn tệp PDF",
      validLayer1Em: "chưa",
      validLayer1TextAfter:
        "được kiểm tra — hãy chọn tệp PDF ở trên để đối chiếu mã SHA-256.",
      revokedPrefix: "Đã thu hồi:",
      revokedText:
        "Chứng chỉ này đã bị đơn vị cấp thu hồi và không còn giá trị hiệu lực.",
      mismatchPrefix: "Cảnh báo (Phát hiện chỉnh sửa):",
      mismatchText: "Tệp PDF tải lên không khớp với mã băm SHA-256 lưu trên blockchain.",
      notFoundPrefix: "Không tìm thấy:",
      notFoundDefault: "Không tồn tại bản ghi chứng chỉ nào cho mã này.",
      rpcErrorPrefix: "Lỗi mạng / RPC:",
      rpcErrorBefore: "Không thể truy vấn nút blockchain (",
      rpcErrorAfter: "). Vui lòng kiểm tra kết nối mạng và cấu hình địa chỉ hợp đồng.",
      fieldCertId: "Mã chứng chỉ",
      fieldIssuer: "Địa chỉ đơn vị cấp",
      fieldIssueDate: "Ngày phát hành",
      fieldSha256: "Mã SHA-256 On-Chain",
      fieldRevokeReason: "Lý do thu hồi",
      fieldReplaces: "Thay thế chứng chỉ",
      contractLabel: "Hợp đồng:",
      notConfigured: "Chưa cấu hình",
      viewFullDetail: "Xem chi tiết đầy đủ",
    },
    detail: {
      title: "Chi tiết Chứng chỉ",
      verifyPdfBtn: "Xác minh tệp PDF",
      backToVerify: "Quay lại Xác minh",
      loading: "Đang tải thông tin chứng chỉ từ blockchain...",
      rpcErrorPrefix: "Lỗi RPC:",
      notFoundText: "Không tìm thấy chứng chỉ trên chuỗi cho mã",
      certIdLabel: "Mã chứng chỉ:",
      badgeRevoked: "ĐÃ THU HỒI",
      badgeActive: "ĐANG HIỆU LỰC",
      fieldIssuer: "Địa chỉ đơn vị cấp",
      fieldIssueDate: "Ngày phát hành",
      fieldSha256: "Mã băm SHA-256",
      fieldRevocationStatus: "Trạng thái hiệu lực",
      statusActive: "Đang hiệu lực",
      statusRevokedPrefix: "Đã thu hồi",
      fieldReplaces: "Thay thế chứng chỉ",
      replacesNone: "Không (Bản cấp mới đầu tiên)",
    },
    admin: {
      title: "Cổng Quản trị",
      subtitle:
        "Quyền ví được kiểm tra trực tiếp từ smart contract; AccessControl trên chuỗi vẫn xác thực thẩm quyền cho mọi giao dịch.",
      walletStatusHeader: "Trạng thái ví",
      connectedWallet: "Ví đang kết nối:",
      notConnected: "Chưa kết nối",
      chainIdLabel: "Chain ID:",
      roleLabel: "Vai trò:",
      roleWrongNetwork: "Sai mạng — chưa kiểm tra quyền",
      roleChecking: "Đang kiểm tra quyền...",
      roleAdmin: "Admin",
      roleIssuer: "Issuer",
      roleNone: "Không có quyền",
      connectMetaMask: "Kết nối MetaMask",
      needMetaMask: "Cần cài MetaMask",
      refreshRoles: "Làm mới quyền",
      checkingRoles: "Đang kiểm tra...",
      singleHeader: "Cấp chứng chỉ đơn",
      modeGenerate: "Tạo PDF + QR mới",
      modeUpload: "Tải PDF có sẵn",
      certIdLabel: "Mã chứng chỉ (Certificate ID)",
      certIdPlaceholder: "VD: CERT-2026-001",
      issueDateLabel: "Ngày cấp",
      studentNameLabel: "Tên sinh viên",
      studentNamePlaceholder: "Nguyễn Văn A",
      courseNameLabel: "Khóa học / Chương trình",
      courseNamePlaceholder: "Blockchain Engineering",
      uploadPdfLabel: "Chọn tệp PDF chứng chỉ có sẵn",
      replacesLabel: "Mã chứng chỉ cũ cần thay thế",
      replacesHint: "(tùy chọn, dùng khi cấp lại bản đã thu hồi)",
      replacesPlaceholder: "Để trống nếu cấp mới",
      submitGenerateBtn: "Tạo PDF + QR & Ký MetaMask",
      submitUploadBtn: "Ký MetaMask với PDF đã chọn",
      processing: "Đang xử lý...",
      previewPdfBtn: "Tải PDF mẫu",
      needIssuerNote: "Cần kết nối ví có quyền ISSUER_ROLE để ký phát hành lên blockchain.",
      redownloadPdfBtn: "Tải lại PDF",
      openVerifyPage: "Mở trang xác minh",
      batchHeader: "Cấp chứng chỉ theo lô (Tải tệp CSV)",
      downloadSampleCsv: "Tải tệp CSV mẫu",
      batchDescBefore: "Định dạng CSV:",
      batchDescMid: "(cột issueDate tùy chọn, tối đa",
      batchDescAfter:
        "chứng chỉ mỗi giao dịch). Hệ thống tự tạo PDF + QR và tính SHA-256 cục bộ cho từng dòng trước khi gọi batchIssueCertificates.",
      csvUploadLabel: "Chọn tệp CSV danh sách sinh viên",
      batchSubmitBtn: (count) => `Tạo PDF & Ký batchIssueCertificates (${count})`,
      batchIssuingBtn: "Đang cấp phát hàng loạt...",
      downloadAllPdfs: (count) => `Tải tất cả PDF (${count})`,
      csvFileLabel: "Tệp:",
      csvTotal: (count) => `Tổng: ${count}`,
      csvValid: (count) => `Hợp lệ: ${count}`,
      csvError: (count) => `Lỗi: ${count}`,
      csvExceeds: (max) => `Vượt giới hạn ${max} dòng`,
      csvColRow: "Dòng",
      csvColCertId: "Mã chứng chỉ",
      csvColStudent: "Tên sinh viên",
      csvColCourse: "Khóa học",
      csvColDate: "Ngày cấp",
      csvColStatus: "Trạng thái",
      csvColHash: "PDF / SHA-256",
      csvStatusPdfReady: "Đã tạo PDF",
      csvStatusReady: "Sẵn sàng",
      roleHeader: "Quản lý phân quyền",
      walletAddressLabel: "Địa chỉ ví",
      grantIssuerBtn: "Cấp ISSUER_ROLE",
      grantingBtn: "Đang cấp...",
      revokeIssuerBtn: "Tước ISSUER_ROLE",
      revokingRoleBtn: "Đang tước...",
      needAdminNote: "Chỉ ví có quyền DEFAULT_ADMIN_ROLE mới quản lý được Issuer.",
      revokeHeader: "Thu hồi chứng chỉ",
      revokeReasonLabel: "Lý do thu hồi",
      revokeBtn: "Thu hồi chứng chỉ",
      sendingTx: "Đang gửi giao dịch...",
      needAdminOrIssuerNote: "Cần kết nối ví Admin hoặc Issuer gốc để thu hồi chứng chỉ.",
      reissueHeader: "Kiểm tra điều kiện cấp lại",
      reissueInputLabel: "Mã chứng chỉ cũ (Replaces Certificate ID)",
      reissuePlaceholder: "Nhập mã chứng chỉ cũ",
      checkBtn: "Kiểm tra",
      checkingBtn: "Đang kiểm tra...",
      reissueNotFound: "Không tìm thấy chứng chỉ này trên blockchain.",
      reissueActive: "Chứng chỉ đang hiệu lực, chưa bị thu hồi nên chưa đủ điều kiện cấp lại.",
      reissueRevokedMsg: "Chứng chỉ đã thu hồi, đủ điều kiện cấp lại. Mã cũ:",
      fillReissueBtn: "Điền vào form Cấp lại",
      errEnterCertId: "Vui lòng nhập Mã chứng chỉ.",
      errEnterAllFields: "Vui lòng nhập đầy đủ Mã chứng chỉ, Tên sinh viên và Khóa học.",
      errSelectExistingPdf: "Vui lòng chọn tệp PDF có sẵn để tính mã băm SHA-256 trước khi ký.",
      errInvalidPdfFile: "Vui lòng chọn tệp định dạng PDF (.pdf) hợp lệ.",
      statusHashingPdf: "Đang tính mã băm SHA-256 của tệp PDF cục bộ...",
      statusGeneratingPdf: "Đang tạo PDF + mã QR và tính SHA-256...",
      statusWaitingMetaMask: "Đang chờ xác nhận giao dịch trên MetaMask...",
      msgPreviewGenerated: (fileName) =>
        `Đã tạo và tải PDF mẫu (${fileName}). Bạn có thể kiểm tra trước khi ký lên blockchain.`,
      msgIssuedGenerated: (certId, fileName) =>
        `Cấp phát thành công chứng chỉ ${certId} và đã tự động tải PDF (${fileName}).`,
      msgIssuedUploaded: (certId, fileName) =>
        `Cấp phát thành công chứng chỉ ${certId} từ tệp PDF có sẵn (${fileName}).`,
      errCsvEmpty:
        "Tệp CSV không có dữ liệu hợp lệ. Cần các cột: certId, studentName, courseName, issueDate.",
      errSelectCsvFirst: "Vui lòng chọn tệp CSV trước.",
      errCsvHasErrors: (count) =>
        `Tệp CSV có ${count} dòng lỗi. Hãy sửa dữ liệu trước khi ký giao dịch.`,
      errCsvLimit: (count, max) =>
        `Số lượng dòng (${count}) vượt quá giới hạn tối đa ${max} chứng chỉ mỗi lần.`,
      progressBatchPdf: (current, total, certId) =>
        `Đang tạo PDF + QR & SHA-256 (${current}/${total}): ${certId}...`,
      progressBatchTx: (count) =>
        `Đang gửi giao dịch batchIssueCertificates (${count} chứng chỉ) qua MetaMask...`,
      msgBatchSuccess: (count) =>
        `Đã cấp phát hàng loạt thành công ${count} chứng chỉ trong 1 giao dịch.`,
      errInvalidAddress: "Địa chỉ ví Ethereum không hợp lệ.",
      msgRoleGranted: (txShort) => `Đã cấp ISSUER_ROLE. Tx: ${txShort}`,
      msgRoleRevoked: (txShort) => `Đã tước ISSUER_ROLE. Tx: ${txShort}`,
      errEnterRevokeId: "Vui lòng nhập mã chứng chỉ cần thu hồi.",
      confirmRevoke: (certId) =>
        `Bạn chắc chắn muốn thu hồi chứng chỉ ${certId}? Thao tác này không thể hoàn tác.`,
      msgRevokeSuccess: (txShort) => `Đã thu hồi chứng chỉ thành công. Tx: ${txShort}`,
      errEnterReissueId: "Vui lòng nhập mã chứng chỉ cũ cần kiểm tra.",
      csvErrMissingId: "Thiếu Mã chứng chỉ",
      csvErrMissingStudent: "Thiếu tên sinh viên",
      csvErrMissingCourse: "Thiếu tên khóa học",
      csvErrDuplicateId: (line) => `Trùng Mã chứng chỉ với dòng ${line}`,
      txErrCancelled: "Bạn đã hủy giao dịch trong MetaMask.",
      txErrCertExists: "Mã chứng chỉ đã tồn tại trên blockchain.",
      txErrHashUsed: "Mã băm SHA-256 của tệp PDF này đã được đăng ký trước đó.",
      txErrEmptyCertId: "Mã chứng chỉ không được để trống.",
      txErrEmptyHash: "Mã băm tài liệu không hợp lệ.",
      txErrReplacedNotFound: "Không tìm thấy mã chứng chỉ cũ cần thay thế.",
      txErrReplacedNotRevoked: "Chứng chỉ cũ chưa bị thu hồi nên chưa thể cấp lại.",
      txErrBatchLimit: (max) => `Số lượng chứng chỉ vượt quá giới hạn tối đa ${max} mỗi giao dịch.`,
      txErrAlreadyRevoked: "Chứng chỉ đã được thu hồi trước đó.",
      txErrCertNotFound: "Không tìm thấy chứng chỉ trên blockchain.",
      txErrInvalidReason: "Mã lý do thu hồi không hợp lệ.",
      txErrUnauthorized: "Ví hiện tại không có đủ quyền để thực hiện giao dịch này.",
      txErrInsufficientFunds: "Ví không đủ ETH để trả phí gas giao dịch.",
      txErrNonceMismatch:
        "Nonce của MetaMask bị lệch sau khi khởi động lại Hardhat Node. Cách sửa: mở MetaMask → dấu 3 chấm → Settings → Advanced → Clear activity tab data, rồi ký lại.",
      txErrRpcOffline:
        "Không thể kết nối tới nút blockchain RPC. Hãy kiểm tra cửa sổ Hardhat Node (hoặc chạy lại run-local.bat) và kết nối mạng.",
      txErrContractMissing:
        "Không tìm thấy hợp đồng EducationCertificate tại VITE_CONTRACT_ADDRESS trên mạng hiện tại. Nếu bạn vừa bật lại Hardhat Node, hãy chạy lại `npm run seed:local` (hoặc `run-local.bat`).",
      txErrDefault: "Giao dịch thất bại.",
      errNoContractAddress: "Chưa cấu hình VITE_CONTRACT_ADDRESS.",
      errInvalidChainId: "VITE_CHAIN_ID không hợp lệ.",
      errReadWalletNetwork: "Không thể đọc mạng từ ví MetaMask.",
      errWrongChain: (actual, expected) =>
        `Sai mạng: ví đang ở Chain ID ${actual}, vui lòng chuyển sang Chain ID ${expected}.`,
      errNoContractCode: (address, chainId) =>
        `Không tìm thấy contract tại ${address} trên Chain ID ${chainId}. Hãy kiểm tra địa chỉ hợp đồng.`,
    },
    hints: {
      errRpcUnreachable:
        "Không kết nối được tới nút blockchain RPC. Hãy đảm bảo cửa sổ Hardhat Node (`npx hardhat node` hoặc `run-local.bat`) đang chạy và `VITE_RPC_URL` chính xác.",
      errContractNotDeployed:
        "Không tìm thấy hợp đồng tại địa chỉ đã cấu hình trên mạng này. Nếu vừa khởi động lại Hardhat Node, hãy chạy lại `npm run seed:local` (hoặc `run-local.bat`) và khởi động lại `npm run dev`.",
      errWebCryptoUnavailable:
        "Trình duyệt chỉ bật Web Crypto API trên HTTPS hoặc `http://localhost`. Vui lòng mở ứng dụng qua `http://localhost:5173` (hoặc HTTPS) để băm tệp PDF.",
      verifyClearFile: "Bỏ chọn PDF",
    },
  },
};
