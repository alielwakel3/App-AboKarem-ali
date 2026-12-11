import { Trip } from '../types/bus';

export function getLocalISODate(offsetDays = 0): string {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

// Official 6 Daily Outbound Departures from Samanoud + Return Fleet
export const DAILY_SCHEDULE_TEMPLATES: Array<
  Omit<Trip, 'id' | 'date' | 'vehicleNumber' | 'capacity' | 'disabledSeats'>
> = [
  {
    code: 'AK-101',
    departureTime: '09:00',
    direction: 'southbound',
    driverNameAr: 'كابتن كريم عبد الرحمن',
    driverNameEn: 'Capt. Kareem Abdelrahman',
    driverPhone: '01014829300',
    vehiclePlate: 'غ ط أ 4821',
    vehicleModel: 'Toyota HiAce 2024',
    status: 'boarding',
  },
  {
    code: 'AK-102',
    departureTime: '12:00',
    direction: 'southbound',
    driverNameAr: 'كابتن حسام الشناوي',
    driverNameEn: 'Capt. Hossam El-Shenawy',
    driverPhone: '01066512084',
    vehiclePlate: 'غ ب د 7319',
    vehicleModel: 'Toyota HiAce 2025',
    status: 'scheduled',
  },
  {
    code: 'AK-103',
    departureTime: '16:00',
    direction: 'southbound',
    driverNameAr: 'كابتن محمود البنا',
    driverNameEn: 'Capt. Mahmoud El-Banna',
    driverPhone: '01129400182',
    vehiclePlate: 'غ س م 2904',
    vehicleModel: 'Toyota HiAce 2024',
    status: 'scheduled',
  },
  {
    code: 'AK-104',
    departureTime: '20:00',
    direction: 'southbound',
    driverNameAr: 'كابتن وليد فتحي',
    driverNameEn: 'Capt. Walid Fathy',
    driverPhone: '01288310445',
    vehiclePlate: 'غ ع ر 6150',
    vehicleModel: 'Toyota HiAce 2025',
    status: 'scheduled',
  },
  {
    code: 'AK-105',
    departureTime: '22:00',
    direction: 'southbound',
    driverNameAr: 'كابتن محمد السقا',
    driverNameEn: 'Capt. Mohamed El-Saqqa',
    driverPhone: '01033418890',
    vehiclePlate: 'غ د هـ 3742',
    vehicleModel: 'Toyota HiAce 2025',
    status: 'scheduled',
  },
  {
    code: 'AK-106',
    departureTime: '00:00',
    direction: 'southbound',
    driverNameAr: 'كابتن شريف النجار',
    driverNameEn: 'Capt. Sherif El-Naggar',
    driverPhone: '01155092311',
    vehiclePlate: 'غ ص ك 9012',
    vehicleModel: 'Toyota HiAce 2024',
    status: 'scheduled',
  },
  {
    code: 'AK-201',
    departureTime: '08:00',
    direction: 'northbound',
    driverNameAr: 'كابتن طارق الدسوقي',
    driverNameEn: 'Capt. Tarek El-Desouky',
    driverPhone: '01092241170',
    vehiclePlate: 'غ ن ص 5512',
    vehicleModel: 'Toyota HiAce 2024',
    status: 'scheduled',
  },
  {
    code: 'AK-202',
    departureTime: '12:00',
    direction: 'northbound',
    driverNameAr: 'كابتن إسلام الجوهري',
    driverNameEn: 'Capt. Islam El-Gohary',
    driverPhone: '01553891022',
    vehiclePlate: 'غ م ل 8043',
    vehicleModel: 'Toyota HiAce 2025',
    status: 'scheduled',
  },
  {
    code: 'AK-203',
    departureTime: '15:00',
    direction: 'northbound',
    driverNameAr: 'كابتن أحمد سلامة',
    driverNameEn: 'Capt. Ahmed Salama',
    driverPhone: '01007719340',
    vehiclePlate: 'غ ق ف 1198',
    vehicleModel: 'Toyota HiAce 2024',
    status: 'scheduled',
  },
  {
    code: 'AK-204',
    departureTime: '19:00',
    direction: 'northbound',
    driverNameAr: 'كابتن عمرو الفقي',
    driverNameEn: 'Capt. Amr El-Feki',
    driverPhone: '01021983341',
    vehiclePlate: 'غ ر ط 4401',
    vehicleModel: 'Toyota HiAce 2025',
    status: 'scheduled',
  },
  {
    code: 'AK-205',
    departureTime: '22:00',
    direction: 'northbound',
    driverNameAr: 'كابتن هاني مبروك',
    driverNameEn: 'Capt. Hany Mabrouk',
    driverPhone: '01148720911',
    vehiclePlate: 'غ و ي 6289',
    vehicleModel: 'Toyota HiAce 2025',
    status: 'scheduled',
  },
  {
    code: 'AK-206',
    departureTime: '02:00',
    direction: 'northbound',
    driverNameAr: 'كابتن خالد المنسي',
    driverNameEn: 'Capt. Khaled El-Mansy',
    driverPhone: '01277450192',
    vehiclePlate: 'غ ح ن 3190',
    vehicleModel: 'Toyota HiAce 2024',
    status: 'scheduled',
  },
];

export function buildTripsForDate(date: string): Trip[] {
  const today = getLocalISODate(0);
  const isToday = date === today;
  return DAILY_SCHEDULE_TEMPLATES.map((tpl) => ({
    ...tpl,
    id: `${tpl.code}_${date}`,
    date,
    vehicleNumber: 1,
    capacity: 15,
    disabledSeats: [],
    status: isToday ? tpl.status : 'scheduled',
  }));
}

export function generateSeedTrips(): Trip[] {
  const dates = [getLocalISODate(0), getLocalISODate(1), getLocalISODate(2)];
  return dates.flatMap((date) => buildTripsForDate(date));
}
