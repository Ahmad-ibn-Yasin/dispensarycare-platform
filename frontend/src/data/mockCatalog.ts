export interface MedicineItem {
  id: number;
  name: string;
  generic_name: string;
  category: string;
  dosage_form: string;
  strength: string;
  manufacturer: string;
  prescription_required: boolean;
  description: string;
  side_effects?: string;
  pharmacies: {
    pharmacy_id: number;
    pharmacy_name: string;
    city: string;
    price: number;
    discounted_price?: number;
    in_stock: boolean;
    available_units: number;
    batch_number: string;
    expiry_date: string;
  }[];
}

export interface CartItem {
  medicine: MedicineItem;
  selectedPharmacyId: number;
  quantity: number;
}

export interface CustomerOrder {
  id: string;
  order_number: string;
  pharmacy_id: number;
  pharmacy_name: string;
  items: {
    medicine_name: string;
    strength: string;
    quantity: number;
    unit_price: number;
  }[];
  total_amount: number;
  fulfillment_type: 'PICKUP' | 'COD';
  status: 'PENDING_CONFIRMATION' | 'PREPARING' | 'READY_FOR_PICKUP' | 'OUT_FOR_DELIVERY' | 'COMPLETED';
  delivery_address?: string;
  customer_name: string;
  customer_phone: string;
  created_at: string;
}

export const MOCK_MEDICINES: MedicineItem[] = [
  {
    id: 1,
    name: "Panadol Extra",
    generic_name: "Paracetamol + Caffeine",
    category: "Analgesic & Antipyretic",
    dosage_form: "Tablet",
    strength: "500mg / 65mg",
    manufacturer: "GSK Pakistan",
    prescription_required: false,
    description: "Fast-acting relief for tough headaches, migraines, muscle ache, toothache, and fever.",
    side_effects: "Mild nausea, restlessness if taken late due to caffeine.",
    pharmacies: [
      {
        pharmacy_id: 1,
        pharmacy_name: "Shaheen Chemist",
        city: "Mianwali",
        price: 35.00,
        discounted_price: 32.00,
        in_stock: true,
        available_units: 140,
        batch_number: "PND-2026A",
        expiry_date: "2027-08-31"
      },
      {
        pharmacy_id: 2,
        pharmacy_name: "Al-Rehman Medicose",
        city: "Mianwali",
        price: 35.00,
        in_stock: true,
        available_units: 45,
        batch_number: "PND-2026B",
        expiry_date: "2027-05-15"
      }
    ]
  },
  {
    id: 2,
    name: "Augmentin 625mg",
    generic_name: "Amoxicillin + Clavulanate Potassium",
    category: "Antibiotics",
    dosage_form: "Tablet",
    strength: "625mg",
    manufacturer: "GSK Pakistan",
    prescription_required: true,
    description: "Broad-spectrum antibacterial treatment for respiratory, skin, soft tissue, and urinary tract infections.",
    side_effects: "Diarrhea, skin rash, stomach upset.",
    pharmacies: [
      {
        pharmacy_id: 1,
        pharmacy_name: "Shaheen Chemist",
        city: "Mianwali",
        price: 380.00,
        discounted_price: 360.00,
        in_stock: true,
        available_units: 85,
        batch_number: "AUG-625-88",
        expiry_date: "2027-02-28"
      },
      {
        pharmacy_id: 2,
        pharmacy_name: "Al-Rehman Medicose",
        city: "Mianwali",
        price: 395.00,
        in_stock: true,
        available_units: 12,
        batch_number: "AUG-625-77",
        expiry_date: "2026-12-31"
      }
    ]
  },
  {
    id: 3,
    name: "Risek 20mg",
    generic_name: "Omeprazole",
    category: "Gastrointestinal",
    dosage_form: "Capsule",
    strength: "20mg",
    manufacturer: "Getz Pharma",
    prescription_required: false,
    description: "Proton pump inhibitor (PPI) reducing stomach acid production for GERD, acid reflux, and peptic ulcers.",
    side_effects: "Headache, abdominal pain, flatulence.",
    pharmacies: [
      {
        pharmacy_id: 1,
        pharmacy_name: "Shaheen Chemist",
        city: "Mianwali",
        price: 240.00,
        discounted_price: 225.00,
        in_stock: true,
        available_units: 60,
        batch_number: "RSK-20-410",
        expiry_date: "2027-11-30"
      }
    ]
  },
  {
    id: 4,
    name: "Arinac Forte",
    generic_name: "Ibuprofen + Pseudoephedrine HCl",
    category: "Cold & Sinus",
    dosage_form: "Tablet",
    strength: "400mg / 60mg",
    manufacturer: "Abbott Laboratories",
    prescription_required: false,
    description: "Multi-symptom relief for sinus congestion, sinus headache, nasal swelling, and fever.",
    side_effects: "Dizziness, sleeplessness, dry mouth.",
    pharmacies: [
      {
        pharmacy_id: 1,
        pharmacy_name: "Shaheen Chemist",
        city: "Mianwali",
        price: 110.00,
        in_stock: true,
        available_units: 95,
        batch_number: "ARN-990-2",
        expiry_date: "2027-04-30"
      }
    ]
  },
  {
    id: 5,
    name: "Softin 10mg",
    generic_name: "Loratadine",
    category: "Antihistamine",
    dosage_form: "Tablet",
    strength: "10mg",
    manufacturer: "Searle Pakistan",
    prescription_required: false,
    description: "Non-drowsy 24-hour relief from seasonal allergic rhinitis, sneezing, runny nose, and hives.",
    side_effects: "Mild dry mouth, fatigue.",
    pharmacies: [
      {
        pharmacy_id: 1,
        pharmacy_name: "Shaheen Chemist",
        city: "Mianwali",
        price: 95.00,
        discounted_price: 90.00,
        in_stock: true,
        available_units: 120,
        batch_number: "SFT-10-881",
        expiry_date: "2028-01-31"
      }
    ]
  },
  {
    id: 6,
    name: "Brufen 400mg",
    generic_name: "Ibuprofen",
    category: "NSAID",
    dosage_form: "Tablet",
    strength: "400mg",
    manufacturer: "Abbott Laboratories",
    prescription_required: false,
    description: "Anti-inflammatory painkiller for dental pain, post-surgical inflammation, joint stiffness, and fever.",
    side_effects: "Indigestion, mild stomach cramps.",
    pharmacies: [
      {
        pharmacy_id: 1,
        pharmacy_name: "Shaheen Chemist",
        city: "Mianwali",
        price: 85.00,
        in_stock: true,
        available_units: 210,
        batch_number: "BRF-400-33",
        expiry_date: "2027-09-30"
      }
    ]
  }
];

export const INITIAL_CUSTOMER_ORDERS: CustomerOrder[] = [
  {
    id: "ord-101",
    order_number: "ORD-2026-9041",
    pharmacy_id: 1,
    pharmacy_name: "Shaheen Chemist",
    items: [
      { medicine_name: "Panadol Extra", strength: "500mg / 65mg", quantity: 2, unit_price: 32.00 },
      { medicine_name: "Risek 20mg", strength: "20mg", quantity: 1, unit_price: 225.00 }
    ],
    total_amount: 289.00,
    fulfillment_type: "PICKUP",
    status: "READY_FOR_PICKUP",
    customer_name: "Regular Customer",
    customer_phone: "+92 300 1234567",
    created_at: "2026-11-04 09:15 AM"
  },
  {
    id: "ord-102",
    order_number: "ORD-2026-8812",
    pharmacy_id: 1,
    pharmacy_name: "Shaheen Chemist",
    items: [
      { medicine_name: "Augmentin 625mg", strength: "625mg", quantity: 1, unit_price: 360.00 }
    ],
    total_amount: 360.00,
    fulfillment_type: "COD",
    delivery_address: "House 14-B, PAF Colony, Mianwali",
    status: "COMPLETED",
    customer_name: "Regular Customer",
    customer_phone: "+92 300 1234567",
    created_at: "2026-11-02 04:30 PM"
  }
];
