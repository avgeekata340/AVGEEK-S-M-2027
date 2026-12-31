// Ranks shared by players and computer pilots. The server counts the points; api/oyun.php has the same steps.
export const RANKS=['Üsteğmen','Yüzbaşı','Binbaşı','Yarbay','Albay','Tuğgeneral','Tümgeneral','Korgeneral','Orgeneral']
export const STEPS=[0,300,900,1900,3400,5500,8200,11800,16000]
export const rankOf=points=>STEPS.filter(p=>points>=p).length-1
export const PLANES=['F-16C','F-4E','F-22A','Typhoon','F-35B','KC-135R','E-7T','F/A-18E','KAAN','A350-900','777-300ER']
