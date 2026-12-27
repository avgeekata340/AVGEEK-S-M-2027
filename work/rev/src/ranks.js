// Ranks shared by players and computer pilots. The server counts the points; api/oyun.php has the same steps.
export const RANKS=['Üsteğmen','Yüzbaşı','Binbaşı','Yarbay','Albay','Tuğgeneral','Tümgeneral','Korgeneral','Orgeneral']
export const STEPS=[0,150,400,800,1400,2200,3200,4500,6000]
export const rankOf=points=>STEPS.filter(p=>points>=p).length-1
export const PLANES=['F-16C','F-4E','F-22A','Typhoon','F-35B']
