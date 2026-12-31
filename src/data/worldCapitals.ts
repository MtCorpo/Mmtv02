import type { CityId, TransitTicketType } from '../types';

export type WorldRegion = 'Europa' | 'Azja' | 'Afryka' | 'Ameryki' | 'Oceania';

export interface WorldCapital {
  code: string;
  country: string;
  capital: string;
  lat: number;
  lng: number;
  region: WorldRegion;
  linkedCityId?: CityId;
}

/** 192 world capitals with real geographic coordinates for the 3D Globe & digital trip planner */
export const WORLD_CAPITALS: WorldCapital[] = [
  // === EUROPA (44) ===
  { code: 'PL', country: 'Polska', capital: 'Warszawa', lat: 52.23, lng: 21.01, region: 'Europa', linkedCityId: 'olkusz' },
  { code: 'DE', country: 'Niemcy', capital: 'Berlin', lat: 52.52, lng: 13.41, region: 'Europa', linkedCityId: 'berlin' },
  { code: 'ES', country: 'Hiszpania', capital: 'Madryt', lat: 40.42, lng: -3.7, region: 'Europa', linkedCityId: 'madrid' },
  { code: 'FR', country: 'Francja', capital: 'Paryż', lat: 48.86, lng: 2.35, region: 'Europa' },
  { code: 'IT', country: 'Włochy', capital: 'Rzym', lat: 41.9, lng: 12.5, region: 'Europa' },
  { code: 'GB', country: 'Wielka Brytania', capital: 'Londyn', lat: 51.51, lng: -0.13, region: 'Europa' },
  { code: 'PT', country: 'Portugalia', capital: 'Lizbona', lat: 38.72, lng: -9.14, region: 'Europa' },
  { code: 'NL', country: 'Holandia', capital: 'Amsterdam', lat: 52.37, lng: 4.9, region: 'Europa' },
  { code: 'BE', country: 'Belgia', capital: 'Bruksela', lat: 50.85, lng: 4.35, region: 'Europa' },
  { code: 'CH', country: 'Szwajcaria', capital: 'Berno', lat: 46.95, lng: 7.45, region: 'Europa' },
  { code: 'AT', country: 'Austria', capital: 'Wiedeń', lat: 48.21, lng: 16.37, region: 'Europa' },
  { code: 'CZ', country: 'Czechy', capital: 'Praga', lat: 50.08, lng: 14.44, region: 'Europa' },
  { code: 'SK', country: 'Słowacja', capital: 'Bratysława', lat: 48.15, lng: 17.11, region: 'Europa' },
  { code: 'HU', country: 'Węgry', capital: 'Budapeszt', lat: 47.5, lng: 19.04, region: 'Europa' },
  { code: 'UA', country: 'Ukraina', capital: 'Kijów', lat: 50.45, lng: 30.52, region: 'Europa' },
  { code: 'RO', country: 'Rumunia', capital: 'Bukareszt', lat: 44.43, lng: 26.1, region: 'Europa' },
  { code: 'BG', country: 'Bułgaria', capital: 'Sofia', lat: 42.7, lng: 23.32, region: 'Europa' },
  { code: 'GR', country: 'Grecja', capital: 'Ateny', lat: 37.98, lng: 23.73, region: 'Europa' },
  { code: 'HR', country: 'Chorwacja', capital: 'Zagrzeb', lat: 45.81, lng: 15.98, region: 'Europa' },
  { code: 'SI', country: 'Słowenia', capital: 'Lublana', lat: 46.05, lng: 14.51, region: 'Europa' },
  { code: 'RS', country: 'Serbia', capital: 'Belgrad', lat: 44.82, lng: 20.46, region: 'Europa' },
  { code: 'BA', country: 'Bośnia i Hercegowina', capital: 'Sarajewo', lat: 43.86, lng: 18.41, region: 'Europa' },
  { code: 'ME', country: 'Czarnogóra', capital: 'Podgorica', lat: 42.44, lng: 19.26, region: 'Europa' },
  { code: 'AL', country: 'Albania', capital: 'Tirana', lat: 41.33, lng: 19.82, region: 'Europa' },
  { code: 'MK', country: 'Macedonia Północna', capital: 'Skopje', lat: 42.0, lng: 21.43, region: 'Europa' },
  { code: 'MD', country: 'Mołdawia', capital: 'Kiszyniów', lat: 47.01, lng: 28.86, region: 'Europa' },
  { code: 'BY', country: 'Białoruś', capital: 'Mińsk', lat: 53.9, lng: 27.57, region: 'Europa' },
  { code: 'LT', country: 'Litwa', capital: 'Wilno', lat: 54.69, lng: 25.28, region: 'Europa' },
  { code: 'LV', country: 'Łotwa', capital: 'Ryga', lat: 56.95, lng: 24.11, region: 'Europa' },
  { code: 'EE', country: 'Estonia', capital: 'Tallinn', lat: 59.44, lng: 24.75, region: 'Europa' },
  { code: 'FI', country: 'Finlandia', capital: 'Helsinki', lat: 60.17, lng: 24.94, region: 'Europa' },
  { code: 'SE', country: 'Szwecja', capital: 'Sztokholm', lat: 59.33, lng: 18.07, region: 'Europa' },
  { code: 'NO', country: 'Norwegia', capital: 'Oslo', lat: 59.91, lng: 10.75, region: 'Europa' },
  { code: 'DK', country: 'Dania', capital: 'Kopenhaga', lat: 55.68, lng: 12.57, region: 'Europa' },
  { code: 'IS', country: 'Islandia', capital: 'Reykjavik', lat: 64.15, lng: -21.94, region: 'Europa' },
  { code: 'IE', country: 'Irlandia', capital: 'Dublin', lat: 53.35, lng: -6.26, region: 'Europa' },
  { code: 'LU', country: 'Luksemburg', capital: 'Luksemburg', lat: 49.61, lng: 6.13, region: 'Europa' },
  { code: 'MT', country: 'Malta', capital: 'Valletta', lat: 35.9, lng: 14.51, region: 'Europa' },
  { code: 'CY', country: 'Cypr', capital: 'Nikozja', lat: 35.19, lng: 33.38, region: 'Europa' },
  { code: 'AD', country: 'Andora', capital: 'Andora', lat: 42.51, lng: 1.52, region: 'Europa' },
  { code: 'MC', country: 'Monako', capital: 'Monako', lat: 43.73, lng: 7.42, region: 'Europa' },
  { code: 'SM', country: 'San Marino', capital: 'San Marino', lat: 43.94, lng: 12.46, region: 'Europa' },
  { code: 'LI', country: 'Liechtenstein', capital: 'Vaduz', lat: 47.14, lng: 9.52, region: 'Europa' },
  { code: 'VA', country: 'Watykan', capital: 'Watykan', lat: 41.9, lng: 12.45, region: 'Europa' },

  // === AZJA (47) ===
  { code: 'JP', country: 'Japonia', capital: 'Tokio', lat: 35.68, lng: 139.69, region: 'Azja' },
  { code: 'KR', country: 'Korea Południowa', capital: 'Seul', lat: 37.57, lng: 126.98, region: 'Azja' },
  { code: 'KP', country: 'Korea Północna', capital: 'Pjongjang', lat: 39.04, lng: 125.76, region: 'Azja' },
  { code: 'CN', country: 'Chiny', capital: 'Pekin', lat: 39.9, lng: 116.4, region: 'Azja' },
  { code: 'MN', country: 'Mongolia', capital: 'Ułan Bator', lat: 47.92, lng: 106.91, region: 'Azja' },
  { code: 'IN', country: 'Indie', capital: 'Nowe Delhi', lat: 28.61, lng: 77.21, region: 'Azja' },
  { code: 'PK', country: 'Pakistan', capital: 'Islamabad', lat: 33.68, lng: 73.05, region: 'Azja' },
  { code: 'BD', country: 'Bangladesz', capital: 'Dhaka', lat: 23.81, lng: 90.41, region: 'Azja' },
  { code: 'LK', country: 'Sri Lanka', capital: 'Sri Dźajawardanapura Kotte', lat: 6.91, lng: 79.89, region: 'Azja' },
  { code: 'NP', country: 'Nepal', capital: 'Katmandu', lat: 27.72, lng: 85.32, region: 'Azja' },
  { code: 'BT', country: 'Bhutan', capital: 'Thimphu', lat: 27.47, lng: 89.64, region: 'Azja' },
  { code: 'MV', country: 'Malediwy', capital: 'Male', lat: 4.18, lng: 73.51, region: 'Azja' },
  { code: 'TH', country: 'Tajlandia', capital: 'Bangkok', lat: 13.76, lng: 100.5, region: 'Azja' },
  { code: 'VN', country: 'Wietnam', capital: 'Hanoi', lat: 21.03, lng: 105.85, region: 'Azja' },
  { code: 'LA', country: 'Laos', capital: 'Wientian', lat: 17.97, lng: 102.63, region: 'Azja' },
  { code: 'KH', country: 'Kambodża', capital: 'Phnom Penh', lat: 11.56, lng: 104.92, region: 'Azja' },
  { code: 'MM', country: 'Mjanma', capital: 'Naypyidaw', lat: 19.76, lng: 96.07, region: 'Azja' },
  { code: 'MY', country: 'Malezja', capital: 'Kuala Lumpur', lat: 3.14, lng: 101.69, region: 'Azja' },
  { code: 'SG', country: 'Singapur', capital: 'Singapur', lat: 1.35, lng: 103.82, region: 'Azja' },
  { code: 'ID', country: 'Indonezja', capital: 'Dżakarta', lat: -6.21, lng: 106.85, region: 'Azja' },
  { code: 'PH', country: 'Filipiny', capital: 'Manila', lat: 14.6, lng: 120.98, region: 'Azja' },
  { code: 'BN', country: 'Brunei', capital: 'Bandar Seri Begawan', lat: 4.9, lng: 114.94, region: 'Azja' },
  { code: 'TL', country: 'Timor Wschodni', capital: 'Dili', lat: -8.56, lng: 125.57, region: 'Azja' },
  { code: 'TR', country: 'Turcja', capital: 'Ankara', lat: 39.93, lng: 32.86, region: 'Azja' },
  { code: 'GE', country: 'Gruzja', capital: 'Tbilisi', lat: 41.72, lng: 44.79, region: 'Azja' },
  { code: 'AM', country: 'Armenia', capital: 'Erywań', lat: 40.18, lng: 44.51, region: 'Azja' },
  { code: 'AZ', country: 'Azerbejdżan', capital: 'Baku', lat: 40.41, lng: 49.87, region: 'Azja' },
  { code: 'KZ', country: 'Kazachstan', capital: 'Astana', lat: 51.17, lng: 71.47, region: 'Azja' },
  { code: 'UZ', country: 'Uzbekistan', capital: 'Taszkent', lat: 41.3, lng: 69.24, region: 'Azja' },
  { code: 'TM', country: 'Turkmenistan', capital: 'Aszchabad', lat: 37.96, lng: 58.33, region: 'Azja' },
  { code: 'KG', country: 'Kirgistan', capital: 'Biszkek', lat: 42.87, lng: 74.57, region: 'Azja' },
  { code: 'TJ', country: 'Tadżykistan', capital: 'Duszanbe', lat: 38.56, lng: 68.77, region: 'Azja' },
  { code: 'AF', country: 'Afganistan', capital: 'Kabul', lat: 34.56, lng: 69.21, region: 'Azja' },
  { code: 'IR', country: 'Iran', capital: 'Teheran', lat: 35.69, lng: 51.39, region: 'Azja' },
  { code: 'IQ', country: 'Irak', capital: 'Bagdad', lat: 33.31, lng: 44.36, region: 'Azja' },
  { code: 'SY', country: 'Syria', capital: 'Damaszek', lat: 33.51, lng: 36.28, region: 'Azja' },
  { code: 'LB', country: 'Liban', capital: 'Bejrut', lat: 33.89, lng: 35.5, region: 'Azja' },
  { code: 'JO', country: 'Jordania', capital: 'Amman', lat: 31.95, lng: 35.93, region: 'Azja' },
  { code: 'IL', country: 'Izrael', capital: 'Jerozolima', lat: 31.77, lng: 35.21, region: 'Azja' },
  { code: 'SA', country: 'Arabia Saudyjska', capital: 'Rijad', lat: 24.71, lng: 46.68, region: 'Azja' },
  { code: 'AE', country: 'Zjednoczone Emiraty Arabskie', capital: 'Abu Zabi', lat: 24.45, lng: 54.38, region: 'Azja' },
  { code: 'QA', country: 'Katar', capital: 'Doha', lat: 25.29, lng: 51.53, region: 'Azja' },
  { code: 'KW', country: 'Kuwejt', capital: 'Kuwejt', lat: 29.38, lng: 47.98, region: 'Azja' },
  { code: 'BH', country: 'Bahrajn', capital: 'Manama', lat: 26.23, lng: 50.59, region: 'Azja' },
  { code: 'OM', country: 'Oman', capital: 'Maskat', lat: 23.59, lng: 58.41, region: 'Azja' },
  { code: 'YE', country: 'Jemen', capital: 'Sana', lat: 15.37, lng: 44.19, region: 'Azja' },
  { code: 'RU', country: 'Rosja', capital: 'Moskwa', lat: 55.76, lng: 37.62, region: 'Azja' },

  // === AFRYKA (52) ===
  { code: 'EG', country: 'Egipt', capital: 'Kair', lat: 30.04, lng: 31.24, region: 'Afryka' },
  { code: 'MA', country: 'Maroko', capital: 'Rabat', lat: 34.02, lng: -6.84, region: 'Afryka' },
  { code: 'DZ', country: 'Algieria', capital: 'Algier', lat: 36.75, lng: 3.06, region: 'Afryka' },
  { code: 'TN', country: 'Tunezja', capital: 'Tunis', lat: 36.81, lng: 10.18, region: 'Afryka' },
  { code: 'LY', country: 'Libia', capital: 'Trypolis', lat: 32.89, lng: 13.19, region: 'Afryka' },
  { code: 'SD', country: 'Sudan', capital: 'Chartum', lat: 15.5, lng: 32.56, region: 'Afryka' },
  { code: 'SS', country: 'Sudan Południowy', capital: 'Dżuba', lat: 4.85, lng: 31.58, region: 'Afryka' },
  { code: 'ET', country: 'Etiopia', capital: 'Addis Abeba', lat: 9.03, lng: 38.74, region: 'Afryka' },
  { code: 'KE', country: 'Kenia', capital: 'Nairobi', lat: -1.29, lng: 36.82, region: 'Afryka' },
  { code: 'TZ', country: 'Tanzania', capital: 'Dodoma', lat: -6.16, lng: 35.75, region: 'Afryka' },
  { code: 'UG', country: 'Uganda', capital: 'Kampala', lat: 0.35, lng: 32.58, region: 'Afryka' },
  { code: 'RW', country: 'Rwanda', capital: 'Kigali', lat: -1.94, lng: 30.06, region: 'Afryka' },
  { code: 'BI', country: 'Burundi', capital: 'Gitega', lat: -3.43, lng: 29.93, region: 'Afryka' },
  { code: 'SO', country: 'Somalia', capital: 'Mogadiszu', lat: 2.05, lng: 45.32, region: 'Afryka' },
  { code: 'DJ', country: 'Dżibuti', capital: 'Dżibuti', lat: 11.58, lng: 43.15, region: 'Afryka' },
  { code: 'ER', country: 'Erytrea', capital: 'Asmara', lat: 15.32, lng: 38.93, region: 'Afryka' },
  { code: 'ZA', country: 'RPA', capital: 'Pretoria', lat: -25.75, lng: 28.23, region: 'Afryka' },
  { code: 'NA', country: 'Namibia', capital: 'Windhuk', lat: -22.56, lng: 17.08, region: 'Afryka' },
  { code: 'BW', country: 'Botswana', capital: 'Gaborone', lat: -24.63, lng: 25.92, region: 'Afryka' },
  { code: 'ZW', country: 'Zimbabwe', capital: 'Harare', lat: -17.83, lng: 31.05, region: 'Afryka' },
  { code: 'ZM', country: 'Zambia', capital: 'Lusaka', lat: -15.39, lng: 28.32, region: 'Afryka' },
  { code: 'MW', country: 'Malawi', capital: 'Lilongwe', lat: -13.97, lng: 33.77, region: 'Afryka' },
  { code: 'MZ', country: 'Mozambik', capital: 'Maputo', lat: -25.97, lng: 32.57, region: 'Afryka' },
  { code: 'MG', country: 'Madagaskar', capital: 'Antananarywa', lat: -18.88, lng: 47.51, region: 'Afryka' },
  { code: 'MU', country: 'Mauritius', capital: 'Port Louis', lat: -20.16, lng: 57.5, region: 'Afryka' },
  { code: 'SC', country: 'Seszele', capital: 'Victoria', lat: -4.62, lng: 55.45, region: 'Afryka' },
  { code: 'KM', country: 'Komory', capital: 'Moroni', lat: -11.7, lng: 43.26, region: 'Afryka' },
  { code: 'LS', country: 'Lesotho', capital: 'Maseru', lat: -29.32, lng: 27.48, region: 'Afryka' },
  { code: 'SZ', country: 'Eswatini', capital: 'Mbabane', lat: -26.31, lng: 31.13, region: 'Afryka' },
  { code: 'AO', country: 'Angola', capital: 'Luanda', lat: -8.84, lng: 13.23, region: 'Afryka' },
  { code: 'CD', country: 'DR Konga', capital: 'Kinszasa', lat: -4.44, lng: 15.27, region: 'Afryka' },
  { code: 'CG', country: 'Kongo', capital: 'Brazzaville', lat: -4.27, lng: 15.28, region: 'Afryka' },
  { code: 'GA', country: 'Gabon', capital: 'Libreville', lat: 0.42, lng: 9.47, region: 'Afryka' },
  { code: 'GQ', country: 'Gwinea Równikowa', capital: 'Malabo', lat: 3.75, lng: 8.78, region: 'Afryka' },
  { code: 'CM', country: 'Kamerun', capital: 'Jaunde', lat: 3.85, lng: 11.5, region: 'Afryka' },
  { code: 'CF', country: 'Republika Środkowoafrykańska', capital: 'Bangi', lat: 4.39, lng: 18.56, region: 'Afryka' },
  { code: 'TD', country: 'Czad', capital: 'Ndżamena', lat: 12.13, lng: 15.05, region: 'Afryka' },
  { code: 'NE', country: 'Niger', capital: 'Niamey', lat: 13.51, lng: 2.13, region: 'Afryka' },
  { code: 'NG', country: 'Nigeria', capital: 'Abudża', lat: 9.06, lng: 7.49, region: 'Afryka' },
  { code: 'BJ', country: 'Benin', capital: 'Porto-Novo', lat: 6.5, lng: 2.63, region: 'Afryka' },
  { code: 'TG', country: 'Togo', capital: 'Lomé', lat: 6.13, lng: 1.22, region: 'Afryka' },
  { code: 'GH', country: 'Ghana', capital: 'Akra', lat: 5.6, lng: -0.19, region: 'Afryka' },
  { code: 'CI', country: 'Wybrzeże Kości Słoniowej', capital: 'Jamusukro', lat: 6.83, lng: -5.29, region: 'Afryka' },
  { code: 'LR', country: 'Liberia', capital: 'Monrovia', lat: 6.32, lng: -10.8, region: 'Afryka' },
  { code: 'SL', country: 'Sierra Leone', capital: 'Freetown', lat: 8.48, lng: -13.23, region: 'Afryka' },
  { code: 'GN', country: 'Gwinea', capital: 'Konakry', lat: 9.54, lng: -13.68, region: 'Afryka' },
  { code: 'GW', country: 'Gwinea Bissau', capital: 'Bissau', lat: 11.86, lng: -15.6, region: 'Afryka' },
  { code: 'GM', country: 'Gambia', capital: 'Bandżul', lat: 13.45, lng: -16.58, region: 'Afryka' },
  { code: 'SN', country: 'Senegal', capital: 'Dakar', lat: 14.72, lng: -17.47, region: 'Afryka' },
  { code: 'MR', country: 'Mauretania', capital: 'Nawakszut', lat: 18.08, lng: -15.98, region: 'Afryka' },
  { code: 'ML', country: 'Mali', capital: 'Bamako', lat: 12.64, lng: -8.0, region: 'Afryka' },
  { code: 'BF', country: 'Burkina Faso', capital: 'Wagadugu', lat: 12.37, lng: -1.52, region: 'Afryka' },

  // === AMERYKI (35) ===
  { code: 'US', country: 'USA', capital: 'Waszyngton', lat: 38.91, lng: -77.04, region: 'Ameryki', linkedCityId: 'new-york' },
  { code: 'CA', country: 'Kanada', capital: 'Ottawa', lat: 45.42, lng: -75.7, region: 'Ameryki' },
  { code: 'MX', country: 'Meksyk', capital: 'Meksyk', lat: 19.43, lng: -99.13, region: 'Ameryki' },
  { code: 'GT', country: 'Gwatemala', capital: 'Gwatemala', lat: 14.63, lng: -90.51, region: 'Ameryki' },
  { code: 'BZ', country: 'Belize', capital: 'Belmopan', lat: 17.25, lng: -88.77, region: 'Ameryki' },
  { code: 'HN', country: 'Honduras', capital: 'Tegucigalpa', lat: 14.07, lng: -87.19, region: 'Ameryki' },
  { code: 'SV', country: 'Salwador', capital: 'San Salvador', lat: 13.69, lng: -89.22, region: 'Ameryki' },
  { code: 'NI', country: 'Nikaragua', capital: 'Managua', lat: 12.11, lng: -86.24, region: 'Ameryki' },
  { code: 'CR', country: 'Kostaryka', capital: 'San José', lat: 9.93, lng: -84.09, region: 'Ameryki' },
  { code: 'PA', country: 'Panama', capital: 'Panama', lat: 8.98, lng: -79.52, region: 'Ameryki' },
  { code: 'CU', country: 'Kuba', capital: 'Hawana', lat: 23.11, lng: -82.37, region: 'Ameryki' },
  { code: 'JM', country: 'Jamajka', capital: 'Kingston', lat: 18.0, lng: -76.79, region: 'Ameryki' },
  { code: 'HT', country: 'Haiti', capital: 'Port-au-Prince', lat: 18.59, lng: -72.31, region: 'Ameryki' },
  { code: 'DO', country: 'Dominikana', capital: 'Santo Domingo', lat: 18.49, lng: -69.93, region: 'Ameryki' },
  { code: 'BS', country: 'Bahamy', capital: 'Nassau', lat: 25.05, lng: -77.36, region: 'Ameryki' },
  { code: 'BB', country: 'Barbados', capital: 'Bridgetown', lat: 13.1, lng: -59.61, region: 'Ameryki' },
  { code: 'TT', country: 'Trynidad i Tobago', capital: 'Port-of-Spain', lat: 10.65, lng: -61.5, region: 'Ameryki' },
  { code: 'AG', country: 'Antigua i Barbuda', capital: "Saint John's", lat: 17.12, lng: -61.85, region: 'Ameryki' },
  { code: 'DM', country: 'Dominika', capital: 'Roseau', lat: 15.3, lng: -61.39, region: 'Ameryki' },
  { code: 'GD', country: 'Grenada', capital: "Saint George's", lat: 12.06, lng: -61.75, region: 'Ameryki' },
  { code: 'KN', country: 'Saint Kitts i Nevis', capital: 'Basseterre', lat: 17.3, lng: -62.72, region: 'Ameryki' },
  { code: 'LC', country: 'Saint Lucia', capital: 'Castries', lat: 14.01, lng: -60.99, region: 'Ameryki' },
  { code: 'VC', country: 'Saint Vincent i Grenadyny', capital: 'Kingstown', lat: 13.16, lng: -61.22, region: 'Ameryki' },
  { code: 'CO', country: 'Kolumbia', capital: 'Bogota', lat: 4.71, lng: -74.07, region: 'Ameryki' },
  { code: 'VE', country: 'Wenezuela', capital: 'Caracas', lat: 10.48, lng: -66.9, region: 'Ameryki' },
  { code: 'GY', country: 'Gujana', capital: 'Georgetown', lat: 6.8, lng: -58.16, region: 'Ameryki' },
  { code: 'SR', country: 'Surinam', capital: 'Paramaribo', lat: 5.85, lng: -55.2, region: 'Ameryki' },
  { code: 'EC', country: 'Ekwador', capital: 'Quito', lat: -0.18, lng: -78.47, region: 'Ameryki' },
  { code: 'PE', country: 'Peru', capital: 'Lima', lat: -12.05, lng: -77.04, region: 'Ameryki' },
  { code: 'BR', country: 'Brazylia', capital: 'Brasília', lat: -15.79, lng: -47.88, region: 'Ameryki' },
  { code: 'BO', country: 'Boliwia', capital: 'La Paz', lat: -16.5, lng: -68.15, region: 'Ameryki' },
  { code: 'PY', country: 'Paragwaj', capital: 'Asunción', lat: -25.26, lng: -57.58, region: 'Ameryki' },
  { code: 'CL', country: 'Chile', capital: 'Santiago', lat: -33.45, lng: -70.67, region: 'Ameryki' },
  { code: 'AR', country: 'Argentyna', capital: 'Buenos Aires', lat: -34.6, lng: -58.38, region: 'Ameryki' },
  { code: 'UY', country: 'Urugwaj', capital: 'Montevideo', lat: -34.9, lng: -56.16, region: 'Ameryki' },

  // === OCEANIA (14) ===
  { code: 'AU', country: 'Australia', capital: 'Canberra', lat: -35.28, lng: 149.13, region: 'Oceania' },
  { code: 'NZ', country: 'Nowa Zelandia', capital: 'Wellington', lat: -41.29, lng: 174.78, region: 'Oceania' },
  { code: 'PG', country: 'Papua-Nowa Gwinea', capital: 'Port Moresby', lat: -9.44, lng: 147.18, region: 'Oceania' },
  { code: 'FJ', country: 'Fidżi', capital: 'Suva', lat: -18.14, lng: 178.44, region: 'Oceania' },
  { code: 'SB', country: 'Wyspy Salomona', capital: 'Honiara', lat: -9.43, lng: 159.96, region: 'Oceania' },
  { code: 'VU', country: 'Vanuatu', capital: 'Port Vila', lat: -17.73, lng: 168.32, region: 'Oceania' },
  { code: 'WS', country: 'Samoa', capital: 'Apia', lat: -13.85, lng: -171.75, region: 'Oceania' },
  { code: 'TO', country: 'Tonga', capital: 'Nukuʻalofa', lat: -21.14, lng: -175.2, region: 'Oceania' },
  { code: 'KI', country: 'Kiribati', capital: 'Tarawa', lat: 1.33, lng: 172.98, region: 'Oceania' },
  { code: 'TV', country: 'Tuvalu', capital: 'Funafuti', lat: -8.52, lng: 179.2, region: 'Oceania' },
  { code: 'NR', country: 'Nauru', capital: 'Yaren', lat: -0.55, lng: 166.93, region: 'Oceania' },
  { code: 'FM', country: 'Mikronezja', capital: 'Palikir', lat: 6.92, lng: 158.16, region: 'Oceania' },
  { code: 'MH', country: 'Wyspy Marshalla', capital: 'Majuro', lat: 7.09, lng: 171.38, region: 'Oceania' },
  { code: 'PW', country: 'Palau', capital: 'Ngerulmud', lat: 7.5, lng: 134.62, region: 'Oceania' },
];

export const REGIONS: ('Wszystkie' | WorldRegion)[] = [
  'Wszystkie',
  'Europa',
  'Azja',
  'Afryka',
  'Ameryki',
  'Oceania',
];

export function haversineKm(aLat: number, aLng: number, bLat: number, bLng: number): number {
  const R = 6371;
  const dLat = ((bLat - aLat) * Math.PI) / 180;
  const dLng = ((bLng - aLng) * Math.PI) / 180;
  const s1 = Math.sin(dLat / 2);
  const s2 = Math.sin(dLng / 2);
  const x =
    s1 * s1 +
    Math.cos((aLat * Math.PI) / 180) * Math.cos((bLat * Math.PI) / 180) * s2 * s2;
  return Math.round(R * 2 * Math.atan2(Math.sqrt(x), Math.sqrt(1 - x)));
}

export interface TripQuote {
  type: TransitTicketType;
  label: string;
  sublabel: string;
  distanceKm: number;
  costPts: number;
  durationLabel: string;
  cashbackPts: number;
}

export function computeTripQuotes(
  from: WorldCapital,
  to: WorldCapital,
  isNewCapital: boolean,
): TripQuote[] {
  const dist = Math.max(25, haversineKm(from.lat, from.lng, to.lat, to.lng));
  const newBonus = isNewCapital ? 25 : 0;

  const transitCost = Math.max(15, Math.min(60, Math.round(15 + dist / 180)));
  const railCost = Math.max(25, Math.min(110, Math.round(25 + dist / 110)));
  const flightCost = Math.max(40, Math.min(165, Math.round(35 + dist / 95)));
  const portalCost = Math.max(60, Math.min(200, Math.round(55 + dist / 130)));

  const fmtHours = (h: number) =>
    h < 1 ? `${Math.max(12, Math.round(h * 60))} min` : `${h.toFixed(1)} godz.`;

  return [
    {
      type: 'transit',
      label: 'Komunikacja miejska',
      sublabel: 'Autobus / metro / e-bilet',
      distanceKm: dist,
      costPts: transitCost,
      durationLabel: fmtHours(Math.min(48, dist / 65)),
      cashbackPts: newBonus,
    },
    {
      type: 'rail',
      label: 'Pociąg Express',
      sublabel: 'Kolej cyfrowa dużych prędkości',
      distanceKm: dist,
      costPts: railCost,
      durationLabel: fmtHours(dist / 240),
      cashbackPts: newBonus + 5,
    },
    {
      type: 'flight',
      label: 'Samolot',
      sublabel: 'Lot międzykontynentalny',
      distanceKm: dist,
      costPts: flightCost,
      durationLabel: fmtHours(0.7 + dist / 820),
      cashbackPts: newBonus + 10,
    },
    {
      type: 'portal',
      label: 'Portal Cyfrowy',
      sublabel: 'Natychmiastowy przeskok',
      distanceKm: dist,
      costPts: portalCost,
      durationLabel: 'Na żywo · 1 sek',
      cashbackPts: newBonus + 15,
    },
  ];
}
