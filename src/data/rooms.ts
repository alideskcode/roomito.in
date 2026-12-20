export type RoomListing = {
  listingId: string;
  title: string;
  roomType: "Single";
  monthlyRent: number;
  securityDeposit: number;
  location: string;
  displayLocation: string;
  propertyType: "Independent";
  brokerageAmount: number;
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
    brokerageAmount: 4000,
    brokeragePercentage: 50,
    available: true,
    images: [
      "/rooms/rmt-001/photo_2026-12-20_16-27-46.jpg",
      "/rooms/rmt-001/photo_2026-12-20_16-27-19.jpg",
      "/rooms/rmt-001/photo_2026-12-20_16-27-40.jpg",
      "/rooms/rmt-001/photo_2026-12-20_16-27-43.jpg",
    ],
  },
];

export function getRoomById(listingId: string) {
  return rooms.find((room) => room.available && room.listingId === listingId);
}
