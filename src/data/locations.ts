export interface CountryEntry {
  country: string;
  cities: string[];
  popular?: boolean;
}

export const BUILTIN_COUNTRIES: CountryEntry[] = [
  { country: 'Uganda', cities: ['Kampala', 'Entebbe', 'Jinja', 'Mbarara', 'Gulu', 'Mbale', 'Fort Portal'], popular: true },
  { country: 'Kenya', cities: ['Nairobi', 'Mombasa', 'Kisumu', 'Nakuru', 'Eldoret', 'Thika'], popular: true },
  { country: 'Tanzania', cities: ['Dar es Salaam', 'Arusha', 'Dodoma', 'Mwanza', 'Zanzibar City', 'Mbeya'], popular: true },
  { country: 'Nigeria', cities: ['Lagos', 'Abuja', 'Port Harcourt', 'Kano', 'Ibadan', 'Enugu'], popular: true },
  { country: 'Ghana', cities: ['Accra', 'Kumasi', 'Tamale', 'Takoradi', 'Cape Coast'], popular: true },
  { country: 'South Africa', cities: ['Johannesburg', 'Cape Town', 'Durban', 'Pretoria', 'Gqeberha'], popular: true },
  { country: 'Rwanda', cities: ['Kigali', 'Butare', 'Gisenyi', 'Musanze'], popular: true },
  { country: 'United Kingdom', cities: ['London', 'Manchester', 'Birmingham', 'Liverpool', 'Leeds', 'Glasgow'] },
  { country: 'United States', cities: ['New York', 'Los Angeles', 'Chicago', 'Houston', 'Miami', 'Atlanta'] },
  { country: 'Germany', cities: ['Berlin', 'Munich', 'Hamburg', 'Frankfurt', 'Cologne'] },
  { country: 'Spain', cities: ['Madrid', 'Barcelona', 'Valencia', 'Seville', 'Bilbao'] },
  { country: 'France', cities: ['Paris', 'Lyon', 'Marseille', 'Lille', 'Nice'] },
  { country: 'Italy', cities: ['Milan', 'Rome', 'Naples', 'Turin', 'Florence'] },
  { country: 'Canada', cities: ['Toronto', 'Vancouver', 'Montreal', 'Calgary', 'Ottawa'] },
  { country: 'Brazil', cities: ['Sao Paulo', 'Rio de Janeiro', 'Belo Horizonte', 'Brasilia'] },
  { country: 'India', cities: ['Mumbai', 'Bengaluru', 'New Delhi', 'Hyderabad', 'Chennai'] },
];

export const MASCOT_ICONS = ['🐂', '⚽', '🏆', '⚡', '🦁', '🦅', '🔥', '🎯'];
