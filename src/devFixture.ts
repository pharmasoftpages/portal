import { type PharmacyInfo, type StockItem } from './types';

export const MOCK_SHEET_ID = 'mock-e2e-sheet-id';
export const MOCK_USERNAME = 'demo-pharmacy';

export const MOCK_PHARMACIST_SVG =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="120" height="140" viewBox="0 0 120 140"><rect width="120" height="140" fill="#e6f4f1"/><circle cx="60" cy="48" r="24" fill="#0f766e"/><path d="M22 128c0-24 17-40 38-40s38 16 38 40" fill="#0f766e"/></svg>`,
  );

export const MOCK_PHARMACY_INFO: PharmacyInfo = {
  pharmacy_name: 'Demo Medical & Hospital Pharmacy',
  pharmacy_type: 'Hospital',
  license_number: 'UP-LKO-2026-11982',
  license_form_type: 'Form 20 & 21',
  license_valid_upto: '2030-12-31',
  licensee_name: 'Rakesh Sharma',
  store_phone: '9876543210',
  store_hours: 'Mon-Sun 9:00 AM to 9:00 PM',
  premises_address: 'Shop 12, Gomti Nagar Main Market, Near Metro Gate 2',
  landmark: 'Opposite City Hospital',
  city: 'Lucknow',
  district: 'Lucknow',
  state: 'Uttar Pradesh',
  pincode: '226010',
  latitude: '26.846700',
  longitude: '80.946200',
  pharmacist_name: 'Vinod Prasad',
  pharmacist_reg_no: 'UPPC-45892',
  pharmacist_valid_upto: '2029-06-30',
  pharmacist_photo_url: MOCK_PHARMACIST_SVG,
  form_doc_checked: 'matched',
  form_doc_note: 'Form 20 & 21 matched locally',
  csv_column_map: '',
  template_id: 'emerald-counter',
  last_updated: '2026-12-30T10:00:00.000Z',
};

export const MOCK_STOCK_ITEMS: StockItem[] = [
  {
    brand_name: 'Augmentin 625 Duo Tablet',
    generic_name: 'Amoxycillin (500mg) + Clavulanic Acid (125mg)',
    manufacturer_name: 'Glaxo SmithKline Pharmaceuticals Ltd',
    ptr: 160.86,
    ptc: 223.42,
    stock_status: '0',
  },
  {
    brand_name: 'Azithral 500 Tablet',
    generic_name: 'Azithromycin (500mg)',
    manufacturer_name: 'Alembic Pharmaceuticals Ltd',
    ptr: 95.3,
    ptc: 132.36,
    stock_status: '11',
  },
  {
    brand_name: 'Ascoril LS Syrup',
    generic_name: 'Ambroxol (30mg/5ml) + Levosalbutamol (1mg/5ml)',
    manufacturer_name: 'Glenmark Pharmaceuticals Ltd',
    ptr: 84.96,
    ptc: 118.0,
    stock_status: 'Low Stock',
  },
  {
    brand_name: 'Allegra 120mg Tablet',
    generic_name: 'Fexofenadine (120mg)',
    manufacturer_name: 'Sanofi India Ltd',
    ptr: 157.54,
    ptc: 218.81,
    stock_status: 'In Stock',
  },
  {
    brand_name: 'Pan 40 Tablet',
    generic_name: 'Pantoprazole (40mg)',
    manufacturer_name: 'Alkem Laboratories Ltd',
    ptr: 110.2,
    ptc: 155.0,
    stock_status: 'Out of Stock',
  },
  {
    brand_name: 'Dolo 650 Tablet',
    generic_name: 'Paracetamol (650mg)',
    manufacturer_name: 'Micro Labs Ltd',
    ptr: 22.1,
    ptc: 33.0,
    stock_status: '24',
  },
  {
    brand_name: 'Avil 25 Tablet',
    generic_name: 'Pheniramine (25mg)',
    manufacturer_name: 'Sanofi India Ltd',
    ptr: 7.89,
    ptc: 10.96,
    stock_status: '14',
  },
  {
    brand_name: 'Atarax 25mg Tablet',
    generic_name: 'Hydroxyzine (25mg)',
    manufacturer_name: "Dr Reddy's Laboratories Ltd",
    ptr: 64.0,
    ptc: 88.5,
    stock_status: '19',
  },
];
