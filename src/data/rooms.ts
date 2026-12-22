export type RoomListing = {
  listingId: string;
  title: string;
  roomType?: "Single" | "1 RK";
  monthlyRent: number;
  securityDeposit: number;
  location: string;
  displayLocation: string;
  propertyType?: "Independent";
  brokeragePercentage: number;
  available: boolean;
  images: string[];
};

export const rooms: RoomListing[] = [
  {
    listingId: "RMT-001",
    title: "Independent Single Room",
    roomType: "Single",
    monthlyRent: 8000,
    securityDeposit: 5000,
    location: "Near Graphic Era University, Dehradun, Uttarakhand",
    displayLocation: "Near Graphic Era University, Dehradun",
    propertyType: "Independent",
    brokeragePercentage: 50,
    available: true,
    images: [
      "/rooms/rmt-001/photo_2026-12-20_16-27-46.jpg",
      "/rooms/rmt-001/photo_2026-12-20_16-27-19.jpg",
      "/rooms/rmt-001/photo_2026-12-20_16-27-40.jpg",
      "/rooms/rmt-001/photo_2026-12-20_16-27-43.jpg",
    ],
  },
  {
    listingId: "RMT-002",
    title: "Independent 1 RK",
    roomType: "1 RK",
    monthlyRent: 9000,
    securityDeposit: 5000,
    location: "Near Graphic Era University, Dehradun, Uttarakhand",
    displayLocation: "Near Graphic Era University, Dehradun",
    propertyType: "Independent",
    brokeragePercentage: 50,
    available: true,
    images: [
      "/img/rooms/rmt-002/2.jpg",
      "/img/rooms/rmt-002/22.jpg",
      "/img/rooms/rmt-002/222.jpg",
      "/img/rooms/rmt-002/2222.jpg",
    ],
  },
];

export function getBrokerageAmount(room: RoomListing) {
  return room.monthlyRent * room.brokeragePercentage / 100;
}

export function getRoomById(listingId: string) {
  return rooms.find((room) => room.available && room.listingId === listingId);
}
