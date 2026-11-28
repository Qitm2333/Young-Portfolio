import { useEffect, useState } from 'react';
import { Language } from '../../types';
import { decryptData } from '../utils/decrypt';
import encryptedData from '../data/education.encrypted.json';

interface SecretData {
  education: { school_zh: string; school_en: string; major_zh: string; major_en: string; period: string };
  workExperiences: Array<{ period: string; type_zh: string; type_en: string; company_zh: string; company_en: string; role_zh: string; role_en: string }>;
  academicExperiences: Array<{ period: string; institution_zh: string; institution_en: string; course_zh: string; course_en: string }>;
}

export function useEducation(language: Language) {
  const [verified, setVerified] = useState(() => sessionStorage.getItem('timelineVerified') === 'true');
  const [verifyInput, setVerifyInput] = useState('');
  const [verifyError, setVerifyError] = useState(false);
  const [secretData, setSecretData] = useState<SecretData | null>(null);
  const [decrypting, setDecrypting] = useState(false);

  useEffect(() => {
    if (!verified) return;
    let cancelled = false;
    setDecrypting(true);
    decryptData<SecretData>(encryptedData).then(data => {
      if (!cancelled) setSecretData(data);
    }).catch(() => {
      if (!cancelled) setVerifyError(true);
    }).finally(() => {
      if (!cancelled) setDecrypting(false);
    });
    return () => { cancelled = true; };
  }, [verified]);

  const handleVerify = () => {
    if (verifyInput.trim() !== '李阳' && verifyInput.trim().toLowerCase() !== 'ly') {
      setVerifyError(true);
      return;
    }
    sessionStorage.setItem('timelineVerified', 'true');
    setVerifyError(false);
    setVerified(true);
  };

  return {
    verified, verifyInput, setVerifyInput, verifyError, decrypting, handleVerify,
    education: secretData?.education,
    workExperiences: secretData?.workExperiences.map(exp => ({
      period: exp.period,
      type: language === 'zh' ? exp.type_zh : exp.type_en,
      company: language === 'zh' ? exp.company_zh : exp.company_en,
      role: language === 'zh' ? exp.role_zh : exp.role_en,
    })) || [],
    academicExperiences: secretData?.academicExperiences.map(exp => ({
      period: exp.period,
      institution: language === 'zh' ? exp.institution_zh : exp.institution_en,
      course: language === 'zh' ? exp.course_zh : exp.course_en,
    })) || [],
  };
}
