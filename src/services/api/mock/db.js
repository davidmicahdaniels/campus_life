/** In-browser "database" for the mock API. Table names follow architecture §7 (snake_case). Persisted to localStorage. */
const KEY = 'cl_mock_db_v3';
export const uid = () => crypto.randomUUID();
export const now = () => new Date().toISOString();
const H = 3600e3;
const ago = (h) => new Date(Date.now() - h * H).toISOString();
const fwd = (d, hourOfDay = 10) => { const x = new Date(Date.now() + d * 24 * H); x.setHours(hourOfDay, 0, 0, 0); return x.toISOString(); };

const C = [6.5178, 3.3984]; // campus centre (uni-1)
const near = (dLat, dLng) => ({ latitude: +(C[0] + dLat).toFixed(5), longitude: +(C[1] + dLng).toFixed(5) });

function seed() {
  const U = 'uni-1';
  const mkProfile = (id, auth, name, email, dept, fac, level, bio, extra = {}) => ({ id, auth_user_id: auth, university_id: U, full_name: name, email, phone: '+23480' + String(Math.abs(hashN(id)) % 100000000).padStart(8, '0'), avatar_path: null, department: dept, faculty: fac, level, bio, status: 'active', is_verified: false, created_at: ago(24 * 90), updated_at: ago(24 * 5), ...extra });
  const profiles = [
    mkProfile('p-student', 'u-student', 'Amara Okafor', 'student@campus.edu', 'Computer Science', 'Science', '300', 'Full-stack tinkerer, coffee enthusiast and chess club regular. Always up for a hackathon.', { is_verified: true }),
    mkProfile('p-new', 'u-new', 'Tunde Bello', 'newbie@campus.edu', 'Economics', 'Social Sciences', '100', 'Fresh in town and finding my feet.'),
    mkProfile('p-vendor', 'u-vendor', 'Chioma Eze', 'vendor@campus.edu', 'Business Administration', 'Management Sciences', '400', 'Running Chioma’s Kitchen and a print shop on campus.', { is_verified: true }),
    mkProfile('p-org', 'u-org', 'Daniel Adeyemi', 'club@campus.edu', 'Electrical Engineering', 'Engineering', '400', 'President, Tech Innovators Club.', { is_verified: true }),
    mkProfile('p-admin', 'u-admin', 'Ngozi Admin', 'admin@campus.edu', 'Student Affairs', 'Administration', 'Staff', 'Campus Life platform administrator.', { is_verified: true }),
    mkProfile('p-s1', 'u-x1', 'Fatima Bello', 'fatima@campus.edu', 'Medicine & Surgery', 'Clinical Sciences', '400', 'Future doctor. Open for study groups.', { is_verified: true }),
    mkProfile('p-s2', 'u-x2', 'Emeka Nwosu', 'emeka@campus.edu', 'Mechanical Engineering', 'Engineering', '200', 'Football, gadgets, good food.'),
    mkProfile('p-s3', 'u-x3', 'Zainab Yusuf', 'zainab@campus.edu', 'Law', 'Law', '300', 'Debater. Moot court enthusiast.'),
    mkProfile('p-s4', 'u-x4', 'Kelechi Obi', 'kelechi@campus.edu', 'Architecture', 'Environmental Sciences', '500', 'Sketching campus one building at a time.', { is_verified: true }),
    mkProfile('p-s5', 'u-x5', 'Bisi Adewale', 'bisi@campus.edu', 'Mass Communication', 'Arts', '200', 'Content creator and photographer.', { is_verified: true }),
    mkProfile('p-s6', 'u-x6', 'Ifeanyi Chukwu', 'ifeanyi@campus.edu', 'Physics', 'Science', '300', 'Numbers person. Tutoring on the side.', { is_verified: true, status: 'suspended' }),
  ];
  const roles = [
    ...profiles.map((p) => ({ id: uid(), user_id: p.id, role: 'student' })),
    { id: uid(), user_id: 'p-vendor', role: 'vendor' }, { id: uid(), user_id: 'p-org', role: 'org_admin' }, { id: uid(), user_id: 'p-admin', role: 'admin' },
  ];

  const listing = (id, seller, title, description, category, type, price, condition, status = 'active', h = 10) => ({ id, seller_id: seller, university_id: U, title, description, category, listing_type: type, price, condition, status, images: [], created_at: ago(h), updated_at: ago(h) });
  const marketplace_listings = [
    listing('m1', 'p-s2', 'HP EliteBook 840 G5 Laptop', 'Core i5 8th gen, 8GB RAM, 256GB SSD. Battery holds about 4 hours. Comes with original charger and a sleeve. Used for one session only.', 'Electronics', 'sale', 180000, 'used', 'active', 5),
    listing('m2', 'p-s5', 'Canon EOS 200D + 18-55mm lens', 'Great for content creation and event shoots. Rent per day or per week — negotiable for students.', 'Electronics', 'rent', 8000, 'like_new', 'active', 30),
    listing('m3', 'p-s1', 'Gray’s Anatomy for Students (4th ed.)', 'Clean copy, minimal highlighting. Perfect for 200L anatomy.', 'Books & Notes', 'sale', 15000, 'used', 'active', 52),
    listing('m4', 'p-student', 'Mini fridge — 90L', 'Works perfectly, quiet compressor. Moving out of hostel so letting it go.', 'Appliances', 'sale', 65000, 'used', 'active', 70),
    listing('m5', 'p-s4', 'A2 drafting board with T-square', 'Used for two years in architecture studio. Swap for a good scale ruler set or A3 portfolio case.', 'Stationery', 'exchange', null, 'used', 'active', 100),
    listing('m6', 'p-s3', 'Black graduation gown (law)', 'Rent for your call-to-bar or mock trial events. Dry-cleaned after every rental.', 'Fashion', 'rent', 5000, 'like_new', 'active', 120),
    listing('m7', 'p-vendor', 'Study desk + ergonomic chair set', 'Sturdy wooden desk with drawer and mesh-back chair. Pickup at Moremi hostel.', 'Furniture', 'sale', 48000, 'used', 'active', 150),
    listing('m8', 'p-s2', 'Football boots size 43', 'Adidas Predator, worn thrice.', 'Sports', 'sale', 22000, 'like_new', 'sold', 200),
    listing('m9', 'p-new', 'Scientific calculator Casio fx-991EX', 'Allowed in all exams. Original, with cover.', 'Stationery', 'sale', 18500, 'new', 'active', 8),
    listing('m10', 'p-s5', 'Ring light with tripod', '18-inch ring light, phone holder included. Great for makeup and content.', 'Electronics', 'rent', 3500, 'used', 'active', 20),
    listing('m11', 'p-s1', 'Lab coat (size M)', 'Used for one semester. Washed and ironed.', 'Fashion', 'sale', 6000, 'used', 'active', 300),
    listing('m12', 'p-s3', 'Contract Law notes (handwritten, 300L)', 'Concise, exam-focused notes. Will exchange for good Criminal Law notes.', 'Books & Notes', 'exchange', null, 'used', 'active', 36),
  ];

  const ev = (id, org, title, description, venue, startD, hr, durH, capacity, category, status = 'published') => ({ id, organizer_id: org, university_id: U, title, description, venue, category, start_date: fwd(startD, hr), end_date: new Date(new Date(fwd(startD, hr)).getTime() + durH * H).toISOString(), capacity, status, image_path: null, created_at: ago(24 * 10), updated_at: ago(24 * 2) });
  const events = [
    ev('e1', 'p-org', 'Campus Hackathon 2026: Build for Students', '24 hours of building, mentoring and pizza. Form teams of up to four and ship a product that solves a real campus problem. Prizes worth ₦500,000, plus mentorship from industry engineers.', 'Faculty of Engineering Auditorium', 5, 9, 24, 120, 'Tech'),
    ev('e2', 'p-admin', 'Freshers’ Orientation & Campus Tour', 'Meet your department, learn how Campus Life works and tour the key buildings with senior student guides.', 'Main Auditorium', 2, 10, 4, 500, 'Academic'),
    ev('e3', 'p-s5', 'Photography Walk & Portfolio Review', 'Golden-hour photo walk across campus followed by a friendly portfolio review.', 'Library Steps', 8, 16, 3, 30, 'Arts & Culture'),
    ev('e4', 'p-org', 'Career Fair: Internships & Graduate Roles', 'Over 40 companies recruiting interns and graduates. Bring copies of your CV.', 'Sports Complex', 14, 9, 7, 800, 'Career'),
    ev('e5', 'p-s1', 'Inter-faculty Football Finals', 'Engineering vs Medicine in the grand finale. Come and cheer!', 'Main Pitch', 1, 16, 2, null, 'Sports'),
    ev('e6', 'p-vendor', 'Entrepreneurship Pitch Night', 'Student founders pitch to a panel of local investors. Watch, network and vote for the audience favourite.', 'Business School Hall', 21, 17, 3, 150, 'Career'),
    ev('e7', 'p-org', 'Intro to Machine Learning Workshop', 'Hands-on Python workshop — bring a laptop.', 'Computer Lab 2', -6, 14, 3, 40, 'Tech'),
    ev('e8', 'p-s4', 'Sketch & Sip: Campus Architecture', 'Relaxed outdoor sketching session. Materials provided.', 'Architecture Courtyard', 10, 15, 2, 25, 'Arts & Culture', 'draft'),
  ];
  const event_registrations = [
    ['e1', 'p-student'], ['e1', 'p-s1'], ['e1', 'p-s2'], ['e1', 'p-s4'], ['e2', 'p-new'], ['e2', 'p-student'], ['e3', 'p-s1'], ['e5', 'p-student'], ['e7', 'p-student'], ['e7', 'p-s2'], ['e4', 'p-s3'],
  ].map(([event_id, student_id], i) => ({ id: uid(), event_id, student_id, registration_status: 'registered', created_at: ago(24 * (i + 1)) }));

  const svc = (id, p, title, description, category, price, h) => ({ id, provider_id: p, university_id: U, title, description, category, price, status: 'active', created_at: ago(h), updated_at: ago(h) });
  const service_listings = [
    svc('s1', 'p-s6', 'Calculus & Physics tutoring (100–200L)', 'Patient one-on-one or small-group sessions. I focus on exam-style problem solving with past questions. Online or at the library.', 'Tutoring', 3000, 40),
    svc('s2', 'p-s5', 'Event photography & short videos', 'Birthdays, hall weeks, club events. Edited photos in 48 hours.', 'Photography', 25000, 90),
    svc('s3', 'p-student', 'Landing pages & small web apps', 'React/Tailwind websites for your club, business or project. Fast turnaround and clean code.', 'Tech & Coding', 40000, 25),
    svc('s4', 'p-s4', 'Logo & flyer design', 'Bold, memorable branding for student businesses and events. Includes two revisions.', 'Design & Creative', 8000, 60),
    svc('s5', 'p-vendor', 'Laundry pickup & delivery (hostels)', 'Wash, dry and fold. Pickup every Monday and Thursday.', 'Laundry & Cleaning', 2500, 130),
    svc('s6', 'p-s3', 'Proofreading & essay editing', 'Dissertations, seminar papers and CVs. I fix structure, grammar and referencing.', 'Writing & Editing', 5000, 15),
    svc('s7', 'p-s2', 'Phone & laptop repairs', 'Screen replacement, battery swaps, OS reinstalls. Honest diagnosis first.', 'Repairs', 6000, 200),
  ];

  const acc = (id, o, title, address, description, rent, room_type, rooms, d, h, amenities) => ({ id, owner_id: o, university_id: U, title, address, description, rent, room_type, available_rooms: rooms, ...near(...d), amenities, status: rooms ? 'available' : 'full', images: [], created_at: ago(h), updated_at: ago(h) });
  const accommodations = [
    acc('a1', 'p-vendor', 'Moremi Court — Self-contain', '14 University Road, Akoka', 'Spacious self-contain with tiled floors, prepaid meter, running water and 24/7 security. 5 minutes’ walk to the main gate.', 450000, 'self_contain', 3, [0.004, 0.003], 20, ['Water', 'Security', 'Prepaid meter', 'Wi-Fi ready']),
    acc('a2', 'p-s4', 'Shared 2-bed apartment (looking for 1)', '7 Jaja Close, Yaba', 'Two-bedroom flat shared by two students. Clean, quiet, great for studying. Fully furnished.', 220000, 'shared', 1, [-0.006, 0.006], 55, ['Furnished', 'Kitchen', 'Wi-Fi']),
    acc('a3', 'p-admin', 'Unity Hostel — bed space', 'Campus North Gate', 'Official hostel bed space, four-in-a-room with study desks and reading lights.', 90000, 'hostel_bed', 12, [0.009, -0.002], 200, ['Reading room', 'Generator', 'Water']),
    acc('a4', 'p-vendor', 'Single room with private bath', '3 Bariga Street', 'Newly painted single room, private bathroom, 24h water. Landlord lives next door.', 180000, 'single', 2, [-0.003, -0.007], 90, ['Private bath', 'Water']),
    acc('a5', 'p-s5', 'Modern studio apartment', 'Lekki Phase 1 (20 min commute)', 'A pretty studio with a balcony, AC and a fitted kitchenette. Ideal for postgraduates.', 780000, 'apartment', 1, [0.02, 0.05], 12, ['AC', 'Furnished', 'Parking', 'Security']),
    acc('a6', 'p-s2', 'Room in 3-bed flat', '22 Herbert Macaulay Way', 'Own room in a 3-bed flat with two other friendly students. Bills split equally.', 160000, 'shared', 0, [-0.009, 0.001], 300, ['Furnished', 'Wi-Fi']),
  ];

  const roommate_listings = [
    { id: 'r1', student_id: 'p-new', title: 'Quiet 100L student looking for a roommate', preferred_location: 'Akoka / Yaba', budget: 150000, move_in_date: fwd(20).slice(0, 10), gender_preference: 'male', preferences: 'Non-smoker, early sleeper, serious about academics. Love cooking on weekends.', status: 'open', created_at: ago(6), updated_at: ago(6) },
    { id: 'r2', student_id: 'p-s3', title: 'Female law student seeks roommate near campus', preferred_location: 'Campus North Gate', budget: 200000, move_in_date: fwd(35).slice(0, 10), gender_preference: 'female', preferences: 'Clean, respectful, no loud music after 10pm. Happy to share chores.', status: 'open', created_at: ago(48), updated_at: ago(48) },
    { id: 'r3', student_id: 'p-s2', title: 'Engineering student — need a flatmate', preferred_location: 'Yaba', budget: 180000, move_in_date: fwd(10).slice(0, 10), gender_preference: 'any', preferences: 'Gamer, friendly. Looking for someone relaxed.', status: 'open', created_at: ago(100), updated_at: ago(100) },
    { id: 'r4', student_id: 'p-s5', title: 'Content creator seeking creative roommate', preferred_location: 'Akoka', budget: 250000, move_in_date: fwd(45).slice(0, 10), gender_preference: 'any', preferences: 'Need a space I can film in occasionally. Tidy and communicative.', status: 'open', created_at: ago(150), updated_at: ago(150) },
  ];

  const sg = (id, c, name, subject, description, status, h, schedule, meeting_place) => ({ id, creator_id: c, university_id: U, name, subject, description, status, schedule, meeting_place, max_members: 12, created_at: ago(h), updated_at: ago(h) });
  const study_groups = [
    sg('g1', 'p-student', 'CSC 301 — Algorithms Crew', 'Computer Science', 'Weekly problem-solving on algorithms, DP and graph theory. We practise past questions together.', 'open', 200, 'Tue & Thu · 5pm', 'Library, Room 3'),
    sg('g2', 'p-s1', 'Anatomy Night Owls', 'Medicine', 'Late-night revision, flashcards and mnemonics for anatomy and physiology.', 'open', 150, 'Mon–Wed · 8pm', 'Medical Library'),
    sg('g3', 'p-s3', 'Moot Court Practice', 'Law', 'Practice oral advocacy and prepare memorials for competitions.', 'open', 100, 'Fri · 4pm', 'Faculty of Law, Hall B'),
    sg('g4', 'p-s6', 'Physics Problem Clinic', 'Physics', 'Bring your stuck problems: mechanics, electromagnetism, quantum basics.', 'open', 60, 'Sat · 11am', 'Science Block A'),
    sg('g5', 'p-org', 'Embedded Systems Lab Group', 'Engineering', 'Arduino and STM32 projects, lab report help.', 'closed', 300, 'Wed · 3pm', 'Engineering Lab 1'),
  ];
  const study_group_members = [
    ['g1', 'p-student', 'creator'], ['g1', 'p-s2', 'member'], ['g1', 'p-new', 'member'], ['g2', 'p-s1', 'creator'], ['g2', 'p-student', 'member'], ['g3', 'p-s3', 'creator'], ['g4', 'p-s6', 'creator'], ['g4', 'p-s2', 'member'], ['g5', 'p-org', 'creator'],
  ].map(([group_id, student_id, role]) => ({ id: uid(), group_id, student_id, role, membership_status: 'active', created_at: ago(24 * 20) }));

  const posts = [
    { id: 'c1', author_id: 'p-s5', university_id: U, content: 'Golden hour at the library steps today 😍 Anyone interested in a campus photo walk next week? Drop a comment!', media: [], status: 'published', created_at: ago(2), updated_at: ago(2) },
    { id: 'c2', author_id: 'p-s1', university_id: U, content: 'Reminder: the Anatomy Night Owls group meets tonight at the Medical Library. Bring your flashcards ☕', media: [], status: 'published', created_at: ago(5), updated_at: ago(5) },
    { id: 'c3', author_id: 'p-s2', university_id: U, content: 'Does anyone know if the shuttle from the north gate runs on Sundays? Asking for a friend 😅', media: [], status: 'published', created_at: ago(9), updated_at: ago(9) },
    { id: 'c4', author_id: 'p-org', university_id: U, content: 'Hackathon registration is open! 120 slots, 24 hours, ₦500k in prizes. Find it under Events and grab your spot before it fills up. 🚀', media: [], status: 'published', created_at: ago(20), updated_at: ago(20) },
    { id: 'c5', author_id: 'p-student', university_id: U, content: 'Tip for 300L CS students: start the algorithms past questions early. The 2022 set mirrors this year’s lecturer style almost exactly.', media: [], status: 'published', created_at: ago(30), updated_at: ago(30) },
    { id: 'c6', author_id: 'p-vendor', university_id: U, content: 'New on the menu at Chioma’s Kitchen: jollof rice + grilled chicken combo for ₦2,500 this week only. 🍗', media: [], status: 'published', created_at: ago(44), updated_at: ago(44) },
    { id: 'c7', author_id: 'p-s4', university_id: U, content: 'Found a black umbrella near the Architecture block. Message me with a description to claim it.', media: [], status: 'published', created_at: ago(70), updated_at: ago(70) },
  ];
  const comments = [
    ['c1', 'p-s1', 'Count me in! 🙌', 1], ['c1', 'p-student', 'Yes please, I’ll bring my camera.', 1], ['c3', 'p-s4', 'It does, but only every two hours.', 8], ['c4', 'p-student', 'Already registered 😎', 19], ['c4', 'p-s2', 'Is there a team-matching session?', 18], ['c5', 'p-new', 'Thanks for the tip, noted!', 28], ['c6', 'p-s2', 'Heading there right now.', 40],
  ].map(([post_id, author_id, content, h]) => ({ id: uid(), post_id, author_id, content, created_at: ago(h), updated_at: ago(h) }));
  const post_likes = [['c1', 'p-s1'], ['c1', 'p-student'], ['c1', 'p-s3'], ['c2', 'p-student'], ['c4', 'p-student'], ['c4', 'p-s1'], ['c4', 'p-s2'], ['c4', 'p-s4'], ['c4', 'p-s5'], ['c5', 'p-s1'], ['c6', 'p-s2'], ['c6', 'p-student']].map(([post_id, user_id]) => ({ id: uid(), post_id, user_id, created_at: ago(1) }));

  const loc = (id, name, category, description, d, address) => ({ id, university_id: U, name, category, description, ...near(...d), address, created_at: ago(24 * 100), updated_at: ago(24 * 100) });
  const campus_locations = [
    loc('l1', 'Main Gate', 'Admin office', 'Primary campus entrance with security checkpoint and visitor registration.', [-0.004, 0.0], 'University Road'),
    loc('l2', 'University Library', 'Library', 'Four-floor library with silent study floors, e-library and 24-hour reading room during exams.', [0.001, 0.001], 'Central Campus'),
    loc('l3', 'Faculty of Engineering', 'Faculty / Department', 'Lecture theatres, labs and the Engineering Auditorium.', [0.004, -0.003], 'North Campus'),
    loc('l4', 'Main Auditorium', 'Lecture hall', '2,000-seat hall for convocation, orientation and big events.', [0.0, 0.004], 'Central Campus'),
    loc('l5', 'Medical Centre', 'Health', 'On-campus clinic with 24-hour emergency care and pharmacy.', [-0.002, -0.004], 'West Campus'),
    loc('l6', 'Student Union Building', 'Admin office', 'SUG offices, club rooms, a bank branch and cafeteria.', [0.002, 0.003], 'Central Campus'),
    loc('l7', 'Moremi Hall', 'Hostel', 'Female undergraduate hostel with 1,200 bed spaces.', [0.006, 0.005], 'East Campus'),
    loc('l8', 'Unity Hall', 'Hostel', 'Mixed postgraduate and undergraduate hostel.', [0.009, -0.002], 'North Gate'),
    loc('l9', 'Sports Complex', 'Sports', 'Football pitch, basketball and tennis courts, gym.', [-0.006, 0.006], 'South Campus'),
    loc('l10', 'Central Cafeteria', 'Cafeteria', 'Affordable meals from 7am to 9pm.', [0.0015, 0.0025], 'Student Union Building'),
    loc('l11', 'Campus Chapel', 'Worship', 'Interdenominational chapel services every Sunday.', [-0.001, -0.002], 'Central Campus'),
    loc('l12', 'Faculty of Law', 'Faculty / Department', 'Moot court room, law library and lecture halls.', [0.005, 0.007], 'East Campus'),
    loc('l13', 'ATM Plaza', 'Bank / ATM', 'Five ATMs and a POS point. Opens 24/7.', [-0.0025, 0.002], 'Near Main Gate'),
    loc('l14', 'Computer Science Dept.', 'Faculty / Department', 'Department offices, labs and the innovation hub.', [0.0035, 0.0005], 'Science Block'),
  ];

  const fv = (id, o, name, description, category, d, location, hours, h, phone) => ({ id, owner_id: o, university_id: U, business_name: name, description, category, location, ...near(...d), opening_hours: hours, phone, price_range: '₦–₦₦', image_path: null, status: 'active', created_at: ago(h), updated_at: ago(h) });
  const wk = (o, c, sat = null, sun = null) => ({ mon: `${o}-${c}`, tue: `${o}-${c}`, wed: `${o}-${c}`, thu: `${o}-${c}`, fri: `${o}-${c}`, sat: sat || 'closed', sun: sun || 'closed' });
  const food_vendors = [
    fv('f1', 'p-vendor', 'Chioma’s Kitchen', 'Home-style Nigerian meals: jollof rice, pounded yam, egusi, grilled chicken and more. Student-friendly portions and prices.', 'Nigerian', [0.0017, 0.0027], 'Student Union Building, Stall 4', wk('07:30', '20:30', '09:00-18:00'), 300, '+2348012345678'),
    fv('f2', 'p-s2', 'Suya Spot', 'Spicy grilled beef, chicken gizzard and fresh yaji. Opens when the sun goes down.', 'Grills & BBQ', [-0.002, 0.003], 'Behind Main Auditorium', wk('17:00', '23:30', '17:00-23:30', '17:00-22:00'), 250, '+2348098765432'),
    fv('f3', 'p-s5', 'Smoothie Hub', 'Fresh fruit smoothies, parfaits and cold-pressed juices. Vegan options available.', 'Drinks & Smoothies', [0.0012, -0.001], 'Library Walkway', wk('09:00', '18:00', '10:00-16:00'), 200, '+2348033221100'),
    fv('f4', 'p-vendor', 'Mama Put Express', 'Quick, filling plates: rice and stew, beans and plantain, moi-moi. Ready in under 5 minutes.', 'Nigerian', [0.006, 0.004], 'Moremi Hall Annex', wk('08:00', '21:00', '08:00-21:00', '12:00-19:00'), 150, '+2348055667788'),
    fv('f5', 'p-s4', 'Crust & Co. Pastries', 'Meat pies, doughnuts, cakes and fresh bread baked daily.', 'Snacks & Pastries', [-0.0035, 0.0018], 'Near Main Gate', wk('06:30', '19:00', '07:00-17:00'), 100, '+2348044332211'),
    fv('f6', 'p-s1', 'Green Bowl', 'Salads, grain bowls and plant-based wraps for health-conscious students.', 'Vegetarian', [0.0042, 0.0004], 'Science Block Forecourt', wk('10:00', '17:00'), 60, '+2348077889900'),
  ];

  const ann = (id, title, content, priority, h, author = 'p-admin', status = 'published') => ({ id, author_id: author, university_id: U, title, content, priority, status, published_at: ago(h), created_at: ago(h), updated_at: ago(h) });
  const announcements = [
    ann('n1', 'Second-semester registration opens Monday', 'Course registration for the second semester opens on Monday at 8:00am and closes on Friday at 5:00pm. Students who have not completed fee payment will not be able to register. Visit the Bursary if you have any payment issues.', 'urgent', 3),
    ann('n2', 'Library extended hours during examinations', 'From next week until the end of examinations the main library will stay open until 2:00am on weekdays. Valid student ID is required after 10pm.', 'high', 28),
    ann('n3', 'Campus Life platform is live 🎉', 'Welcome to Campus Life, the single place for events, marketplace, accommodation, study groups and more. Verify your student status to unlock posting features.', 'normal', 72),
    ann('n4', 'Water maintenance in Moremi & Unity halls', 'Water supply will be interrupted from 10am–2pm on Thursday for maintenance. Please store enough water in advance.', 'high', 50),
    ann('n5', 'SUG election timetable released', 'Nominations open on the 15th, campaigns run for two weeks and voting takes place on the last Friday of the month.', 'normal', 120),
    ann('n6', 'Reminder: ID cards for new students', 'New students should collect ID cards from the Student Affairs office between 9am and 3pm, Mondays–Thursdays.', 'low', 200),
  ];

  const opp = (id, pub, title, description, type, deadlineD, url, org, h, location = 'Remote / Nigeria') => ({ id, publisher_id: pub, university_id: U, title, description, opportunity_type: type, deadline: deadlineD === null ? null : fwd(deadlineD, 23), application_url: url, organization: org, location, status: 'active', created_at: ago(h), updated_at: ago(h) });
  const opportunities = [
    opp('o1', 'p-admin', 'MTN Foundation Undergraduate Scholarship', 'Merit- and need-based scholarship for undergraduates in science, engineering and technology programmes. Covers tuition and a stipend.', 'scholarship', 25, 'https://example.org/mtn-scholarship', 'MTN Foundation', 60),
    opp('o2', 'p-org', 'Summer Software Engineering Internship', 'Eight-week paid internship working with a product team on a real feature. Open to 300L+ CS and engineering students.', 'internship', 12, 'https://example.org/internship', 'Paystack', 25, 'Lagos (hybrid)'),
    opp('o3', 'p-vendor', 'Campus Brand Ambassador (Part-time)', 'Represent a growing food-tech brand on campus. Flexible hours, performance bonuses.', 'job', 4, 'https://example.org/ambassador', 'FoodHub', 14),
    opp('o4', 'p-admin', 'Chevening Scholarship (UK Master’s)', 'Fully funded master’s scholarship at any UK university for future leaders.', 'scholarship', 45, 'https://example.org/chevening', 'UK Government', 150, 'United Kingdom'),
    opp('o5', 'p-org', 'Google Africa Developer Scholarship', 'Learn cloud and mobile development with Google-sponsored training and certification.', 'fellowship', 30, 'https://example.org/gads', 'Google', 80, 'Remote'),
    opp('o6', 'p-admin', 'National Essay Competition 2026', 'Write on “Technology and the Future of African Education”. Winners receive ₦250,000 and publication.', 'competition', 18, 'https://example.org/essay', 'Ministry of Education', 40),
    opp('o7', 'p-s1', 'Community Health Outreach Volunteers', 'Join medical students for monthly outreach in nearby communities. Training provided.', 'volunteering', 9, 'https://example.org/outreach', 'Campus Health Club', 18, 'Lagos'),
    opp('o8', 'p-admin', 'Shell Undergraduate Bursary', 'Annual bursary awarded to the top engineering and geoscience students.', 'grant', -3, 'https://example.org/shell', 'Shell Nigeria', 300),
  ];

  const conversations = [
    { id: 'cv1', conversation_type: 'direct', created_at: ago(72), updated_at: ago(2) },
    { id: 'cv2', conversation_type: 'direct', created_at: ago(30), updated_at: ago(26) },
    { id: 'cv3', conversation_type: 'direct', created_at: ago(10), updated_at: ago(10) },
  ];
  const conversation_members = [['cv1', 'p-student'], ['cv1', 'p-s2'], ['cv2', 'p-student'], ['cv2', 'p-vendor'], ['cv3', 'p-s5'], ['cv3', 'p-student']].map(([conversation_id, user_id]) => ({ id: uid(), conversation_id, user_id }));
  const msg = (cv, s, content, h) => ({ id: uid(), conversation_id: cv, sender_id: s, content, created_at: ago(h), edited_at: null, deleted: false });
  const messages = [
    msg('cv1', 'p-student', 'Hi Emeka, is the HP EliteBook still available?', 3), msg('cv1', 'p-s2', 'Yes it is! Battery health is around 85%.', 2.6), msg('cv1', 'p-student', 'Great. Can I come see it tomorrow afternoon?', 2.2), msg('cv1', 'p-s2', 'Sure, meet me at the library steps at 3pm.', 2),
    msg('cv2', 'p-student', 'Hello! Do you deliver to Moremi hostel?', 27), msg('cv2', 'p-vendor', 'Yes we do, free delivery for orders above ₦2,000 😊', 26),
    msg('cv3', 'p-s5', 'Hey! Loved your hackathon post. Want to team up?', 10),
  ];

  const mkN = (user, type, title, message, ref, rt, h, read = false) => ({ id: uid(), user_id: user, title, message, type, reference_id: ref, reference_type: rt, is_read: read, created_at: ago(h) });
  const notifications = [
    mkN('p-student', 'announcement', 'Second-semester registration opens Monday', 'Course registration opens at 8:00am on Monday.', 'n1', 'announcement', 3),
    mkN('p-student', 'message', 'New message from Emeka Nwosu', 'Sure, meet me at the library steps at 3pm.', 'cv1', 'conversation', 2),
    mkN('p-student', 'event', 'Reminder: Inter-faculty Football Finals', 'Starts tomorrow at 4:00pm at the Main Pitch.', 'e5', 'event', 8),
    mkN('p-student', 'community', 'Fatima Bello liked your post', '“Tip for 300L CS students: start the algorithms past questions early…”', 'c5', 'post', 20, true),
    mkN('p-student', 'opportunity', 'Deadline approaching: Campus Brand Ambassador', 'Applications close in 4 days.', 'o3', 'opportunity', 36),
    mkN('p-student', 'verification', 'Your student verification was approved', 'You now have full access to Campus Life.', null, null, 24 * 60, true),
    mkN('p-student', 'study_group', 'Emeka Nwosu joined CSC 301 — Algorithms Crew', 'Your group now has 3 members.', 'g1', 'study_group', 60, true),
    mkN('p-admin', 'system', 'New verification requests waiting', '2 students are waiting for review.', null, null, 5),
    mkN('p-new', 'system', 'Welcome to Campus Life 👋', 'Verify your student status to unlock posting and registration features.', null, null, 24),
  ];

  const org = (id, name, description, creator, h, category, status = 'active') => ({ id, university_id: U, name, description, logo_path: null, category, created_by: creator, status, created_at: ago(h), updated_at: ago(h) });
  const organizations = [
    org('og1', 'Tech Innovators Club', 'Building the next generation of African tech leaders — workshops, hackathons and open-source sprints.', 'p-org', 24 * 200, 'Technology'),
    org('og2', 'Campus Debate Society', 'Weekly debates, public speaking drills and inter-university tournaments.', 'p-s3', 24 * 150, 'Academic'),
    org('og3', 'Photography & Film Club', 'Photo walks, film screenings and editing workshops.', 'p-s5', 24 * 100, 'Arts & Culture'),
    org('og4', 'Medical Students Association', 'Welfare, outreach and academic support for medical students.', 'p-s1', 24 * 300, 'Health'),
    org('og5', 'Entrepreneurs’ Circle', 'Pitch nights, mentorship and startup resources for student founders.', 'p-vendor', 24 * 90, 'Business'),
  ];
  const organization_members = [
    ['og1', 'p-org', 'admin'], ['og1', 'p-student', 'member'], ['og1', 'p-s2', 'member'], ['og2', 'p-s3', 'admin'], ['og2', 'p-s4', 'member'], ['og3', 'p-s5', 'admin'], ['og3', 'p-student', 'member'], ['og4', 'p-s1', 'admin'], ['og5', 'p-vendor', 'admin'], ['og5', 'p-s5', 'member'],
  ].map(([organization_id, student_id, role]) => ({ id: uid(), organization_id, student_id, role, membership_status: 'active', created_at: ago(24 * 20) }));

  const vendor_profiles = [
    { id: 'v1', owner_id: 'p-vendor', university_id: U, business_name: 'Chioma Prints & Copies', description: 'Printing, photocopy, lamination, binding and project typing. Rush jobs welcome.', category: 'Printing & Photocopy', location: 'Student Union Building, Shop 7', phone: '+2348012345678', email: 'prints@campus.edu', website: null, logo_path: null, verification_status: 'verified', created_at: ago(24 * 100), updated_at: ago(24 * 30) },
    { id: 'v2', owner_id: 'p-s5', university_id: U, business_name: 'Lens & Co.', description: 'Passport photos, ID photography and event coverage.', category: 'Tech', location: 'Library Walkway', phone: '+2348033221100', email: null, website: null, logo_path: null, verification_status: 'pending', created_at: ago(24 * 20), updated_at: ago(24 * 2) },
    { id: 'v3', owner_id: 'p-s2', university_id: U, business_name: 'Gadget Garage', description: 'Phone accessories, chargers, earphones and power banks at student prices.', category: 'Electronics', location: 'Behind Main Auditorium', phone: '+2348098765432', email: null, website: null, logo_path: null, verification_status: 'unverified', created_at: ago(24 * 40), updated_at: ago(24 * 40) },
  ];

  const doc = (label) => `data:image/svg+xml;utf8,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='640' height='400' viewBox='0 0 640 400'><rect width='640' height='400' fill='#eef0ff'/><rect x='30' y='30' width='580' height='340' rx='20' fill='#fff' stroke='#4f46e5' stroke-width='4'/><circle cx='130' cy='150' r='60' fill='#c7caff'/><rect x='230' y='110' width='300' height='24' rx='6' fill='#4f46e5'/><rect x='230' y='160' width='240' height='16' rx='6' fill='#c7caff'/><rect x='230' y='195' width='260' height='16' rx='6' fill='#c7caff'/><text x='60' y='320' font-family='sans-serif' font-size='28' fill='#151a2e'>${label}</text></svg>`)}`;
  const mock_files = {
    'verification-documents/u-x2/id-card.svg': doc('STUDENT ID — Emeka Nwosu'),
    'verification-documents/u-x3/admission-letter.svg': doc('ADMISSION LETTER — Zainab Yusuf'),
    'verification-documents/u-x1/old-id.svg': doc('STUDENT ID — expired'),
  };
  const verification_requests = [
    { id: 'vr1', student_id: 'p-s2', document_path: 'verification-documents/u-x2/id-card.svg', status: 'pending', reviewed_by: null, reviewed_at: null, review_note: null, created_at: ago(6) },
    { id: 'vr2', student_id: 'p-s3', document_path: 'verification-documents/u-x3/admission-letter.svg', status: 'pending', reviewed_by: null, reviewed_at: null, review_note: null, created_at: ago(30) },
    { id: 'vr3', student_id: 'p-s1', document_path: 'verification-documents/u-x1/old-id.svg', status: 'approved', reviewed_by: 'p-admin', reviewed_at: ago(24 * 50), review_note: 'Verified against registry.', created_at: ago(24 * 51) },
  ];

  const reports = [
    { id: 'rp1', reporter_id: 'p-student', reported_user_id: 'p-s2', content_type: 'listing', content_id: 'm8', reason: 'scam_or_fraud', details: 'Item listed as sold but seller keeps replying to messages asking for deposits.', status: 'open', created_at: ago(8), updated_at: ago(8) },
    { id: 'rp2', reporter_id: 'p-s1', reported_user_id: 'p-s6', content_type: 'user', content_id: 'p-s6', reason: 'harassment', details: 'Repeated unwanted messages after I declined tutoring.', status: 'reviewing', created_at: ago(30), updated_at: ago(12) },
    { id: 'rp3', reporter_id: 'p-s3', reported_user_id: 'p-s2', content_type: 'post', content_id: 'c3', reason: 'spam', details: 'Posts the same question multiple times a day.', status: 'open', created_at: ago(48), updated_at: ago(48) },
    { id: 'rp4', reporter_id: 'p-new', reported_user_id: 'p-s4', content_type: 'accommodation', content_id: 'a2', reason: 'misinformation', details: 'Photos do not match the apartment.', status: 'dismissed', created_at: ago(200), updated_at: ago(180) },
  ];
  const moderation_actions = [
    { id: uid(), admin_id: 'p-admin', report_id: 'rp4', action: 'dismiss', reason: 'Listing was verified in person. No violation.', target_type: 'accommodation', target_id: 'a2', created_at: ago(180) },
    { id: uid(), admin_id: 'p-admin', report_id: 'rp2', action: 'warn_user', reason: 'Warned user about respectful communication.', target_type: 'user', target_id: 'p-s6', created_at: ago(12) },
  ];

  return {
    universities: [], profiles, user_roles: roles, verification_requests, marketplace_listings, service_listings, events, event_registrations, accommodations, roommate_listings,
    study_groups, study_group_members, posts, comments, post_likes, campus_locations, food_vendors, announcements, opportunities, conversations, conversation_members, messages,
    notifications, notification_preferences: [], organizations, organization_members, vendor_profiles, reports, moderation_actions, _files: mock_files,
  };
}
function hashN(s) { return [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) | 0, 7); }

function load() {
  try { const raw = localStorage.getItem(KEY); if (raw) return JSON.parse(raw); } catch { /* fall through to seed */ }
  return seed();
}
export let db = load();
let timer = null;
export function save() {
  clearTimeout(timer);
  timer = setTimeout(() => { try { localStorage.setItem(KEY, JSON.stringify(db)); } catch { /* quota exceeded: keep in memory */ } }, 120);
}
export function resetMockDb() {
  ['cl_mock_db_v3', 'cl_mock_files', 'cl_mock_auth_users', 'cl_mock_auth_session'].forEach((k) => localStorage.removeItem(k));
  db = seed();
  localStorage.setItem(KEY, JSON.stringify(db));
}
// Make seeded private documents available to the mock storage layer.
try {
  const existing = JSON.parse(localStorage.getItem('cl_mock_files') || '{}');
  const merged = { ...db._files, ...existing };
  localStorage.setItem('cl_mock_files', JSON.stringify(merged));
} catch { /* ignore */ }
