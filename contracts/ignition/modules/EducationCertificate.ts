import { buildModule } from "@nomicfoundation/hardhat-ignition/modules";

const EducationCertificateModule = buildModule("EducationCertificateModule", (m) => {
  const educationCertificate = m.contract("EducationCertificate");
  return { educationCertificate };
});

export default EducationCertificateModule;

