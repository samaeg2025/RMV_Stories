
import { Settings, WrestlingMove } from './types';

export const DEFAULT_SETTINGS: Settings = {
  theme: 'light',
  primaryColor: '#4f46e5',    // Indigo 600
  secondaryColor: '#ec4899', // Pink 500
  titleFontSize: '2.25rem',   // text-4xl
  titleColor: '#111827',      // Gray 900
  bodyFontSize: '1.125rem',    // text-lg
  bodyColor: '#374151',       // Gray 700
  arabicFont: 'font-arabic-1',
  englishFont: 'font-english-1',
  generalAIInstruction: 'You are a master storyteller. Create compelling and dramatic narratives.'
};

export const WRESTLING_MOVES: WrestlingMove[] = [
  { "Name": "Suplex", "Description": "A throw in which the wrestler lifts their opponent over their head and slams them onto their back.", "Damage Effect Number": 8, "Block Effect Number": 6, "Hit Chance": 8 },
  { "Name": "DDT", "Description": "A move where the wrestler falls backward while holding the opponent in a front facelock, driving their head into the mat.", "Damage Effect Number": 9, "Block Effect Number": 5, "Hit Chance": 9 },
  { "Name": "Powerbomb", "Description": "The wrestler lifts the opponent onto their shoulders and then slams them down onto the mat.", "Damage Effect Number": 10, "Block Effect Number": 8, "Hit Chance": 7 },
  { "Name": "Clothesline", "Description": "An attack where a wrestler runs towards an opponent and extends their arm, hitting the opponent in the neck or chest.", "Damage Effect Number": 6, "Block Effect Number": 4, "Hit Chance": 10 },
  { "Name": "Dropkick", "Description": "A kick executed by jumping into the air and kicking the opponent with both feet.", "Damage Effect Number": 7, "Block Effect Number": 3, "Hit Chance": 8 },
  { "Name": "Spear", "Description": "A running tackle where the wrestler drives their shoulder into the opponent's midsection.", "Damage Effect Number": 8, "Block Effect Number": 9, "Hit Chance": 9 },
  { "Name": "Sharpshooter", "Description": "A submission hold where the wrestler twists the opponent's legs and applies pressure to their lower back.", "Damage Effect Number": 7, "Block Effect Number": 2, "Hit Chance": 9 },
  { "Name": "Chokeslam", "Description": "A move where the wrestler grabs the opponent by the throat, lifts them up, and slams them to the mat.", "Damage Effect Number": 9, "Block Effect Number": 8, "Hit Chance": 7 },
  { "Name": "Superkick", "Description": "A high, straight kick to the opponent's head or chin.", "Damage Effect Number": 7, "Block Effect Number": 4, "Hit Chance": 9 },
  { "Name": "German Suplex", "Description": "A belly-to-back suplex where the wrestler bridges to create a pin.", "Damage Effect Number": 8, "Block Effect Number": 6, "Hit Chance": 8 },
  { "Name": "Moonsault", "Description": "A backward flip off the top rope, landing on a standing or downed opponent.", "Damage Effect Number": 9, "Block Effect Number": 3, "Hit Chance": 7 },
  { "Name": "Frog Splash", "Description": "A splash from the top rope where the wrestler extends and retracts their arms and legs, resembling a frog.", "Damage Effect Number": 8, "Block Effect Number": 3, "Hit Chance": 8 },
  { "Name": "Sleeper Hold", "Description": "A submission hold that applies pressure to the carotid arteries in the neck, causing the opponent to pass out.", "Damage Effect Number": 6, "Block Effect Number": 1, "Hit Chance": 10 }
];

export const FONT_OPTIONS = {
    arabic: [
        { label: 'Cairo', value: 'font-arabic-1' },
        { label: 'Changa', value: 'font-arabic-2' },
        { label: 'Lateef', value: 'font-arabic-3' },
        { label: 'Noto Kufi Arabic', value: 'font-arabic-4' },
    ],
    english: [
        { label: 'Roboto', value: 'font-english-1' },
        { label: 'Open Sans', value: 'font-english-2' },
        { label: 'Montserrat', value: 'font-english-3' },
        { label: 'Lato', value: 'font-english-4' },
    ]
}
