// Templat teks asal daripada Dashboard Pelaporan Kokurikulum (berasaskan kata kunci, bukan AI).
export function pelaksanaan(aktiviti) {
  const aktivitiLower = aktiviti.toLowerCase();
  
  // Check for craft/making activities
  if (aktivitiLower.includes('membuat') || aktivitiLower.includes('mencipta') || aktivitiLower.includes('menghasilkan')) {
    if (aktivitiLower.includes('kapal terbang') || aktivitiLower.includes('origami') || aktivitiLower.includes('kertas')) {
      return '1. Membahagikan murid kepada beberapa kumpulan.\n2. Setiap kumpulan disediakan kertas A4 dan bahan-bahan yang diperlukan.\n3. Guru memberikan demonstrasi langkah demi langkah.\n4. Setiap murid diberikan masa untuk menyiapkan hasil kerja mereka.\n5. Wakil setiap kumpulan membentangkan hasil tugasan.';
    } else if (aktivitiLower.includes('roket')) {
      return '1. Membahagikan murid kepada beberapa kumpulan.\n2. Guru menerangkan konsep asas roket dan fizik yang terlibat.\n3. Setiap kumpulan disediakan bahan-bahan untuk membina roket.\n4. Murid membina roket mengikut arahan dan panduan.\n5. Setiap kumpulan menguji roket yang telah dibina.\n6. Perbincangan tentang kejayaan dan penambahbaikan yang boleh dibuat.';
    } else {
      return '1. Membahagikan murid kepada beberapa kumpulan.\n2. Setiap kumpulan disediakan bahan-bahan yang diperlukan.\n3. Guru memberikan demonstrasi dan panduan.\n4. Murid bekerja dalam kumpulan untuk menyiapkan tugasan.\n5. Setiap kumpulan membentangkan hasil kerja mereka.';
    }
  }
  
  // Check for sports/physical activities
  else if (aktivitiLower.includes('bola') || aktivitiLower.includes('lari') || aktivitiLower.includes('latihan') || aktivitiLower.includes('permainan')) {
    return '1. Murid dikumpulkan di padang/dewan untuk sesi taklimat.\n2. Guru memimpin sesi pemanasan dan regangan selama 10 minit.\n3. Murid dibahagikan kepada beberapa kumpulan.\n4. Setiap kumpulan melaksanakan aktiviti yang telah dirancang.\n5. Sesi penyejukan dan regangan dijalankan.\n6. Perbincangan ringkas tentang aktiviti yang dijalankan.';
  }
  
  // Check for uniform unit activities
  else if (aktivitiLower.includes('kawad') || aktivitiLower.includes('perbarisan') || aktivitiLower.includes('formasi')) {
    return '1. Anggota berkumpul di padang kawad untuk sesi taklimat.\n2. Pemeriksaan kekemasan pakaian seragam dan kelengkapan.\n3. Latihan pergerakan asas kawad (berhenti, jalan, belok).\n4. Latihan formasi kumpulan secara berpasukan.\n5. Simulasi perbarisan penuh dengan arahan komander.\n6. Penilaian prestasi dan maklum balas kepada anggota.';
  }
  
  // Check for presentation/speaking activities
  else if (aktivitiLower.includes('persembahan') || aktivitiLower.includes('pembentangan') || aktivitiLower.includes('pidato') || aktivitiLower.includes('bercerita')) {
    return '1. Murid dibahagikan mengikut giliran untuk membuat persembahan.\n2. Setiap murid/kumpulan diberi masa untuk persediaan akhir.\n3. Persembahan dijalankan mengikut urutan yang ditetapkan.\n4. Sesi soal jawab dijalankan selepas setiap persembahan.\n5. Guru dan rakan memberikan maklum balas yang membina.\n6. Penilaian dan penganugerahan kepada persembahan terbaik.';
  }
  
  // Check for art activities
  else if (aktivitiLower.includes('lukis') || aktivitiLower.includes('melukis') || aktivitiLower.includes('mewarna') || aktivitiLower.includes('seni')) {
    return '1. Murid dibahagikan kepada beberapa kumpulan.\n2. Setiap kumpulan disediakan bahan lukisan dan alatan seni.\n3. Guru menunjukkan contoh dan teknik melukis.\n4. Murid diberi kebebasan untuk berkarya mengikut kreativiti masing-masing.\n5. Hasil karya dipamerkan untuk dilihat oleh semua.\n6. Perbincangan dan penilaian terhadap hasil karya.';
  }
  
  // Check for experiment/science activities
  else if (aktivitiLower.includes('eksperimen') || aktivitiLower.includes('kajian') || aktivitiLower.includes('penyelidikan') || aktivitiLower.includes('uji kaji')) {
    return '1. Murid dibahagikan kepada kumpulan-kumpulan kecil.\n2. Setiap kumpulan disediakan peralatan dan bahan untuk eksperimen.\n3. Guru menerangkan prosedur keselamatan dan langkah-langkah eksperimen.\n4. Murid menjalankan eksperimen dengan bimbingan guru.\n5. Setiap kumpulan merekodkan pemerhatian dan keputusan.\n6. Perbincangan dan pembentangan dapatan eksperimen.';
  }
  
  // Generic implementation for other activities
  else {
    return '1. Membahagikan murid kepada beberapa kumpulan.\n2. Guru memberikan taklimat ringkas tentang aktiviti.\n3. Setiap kumpulan melaksanakan aktiviti yang dirancang.\n4. Murid bekerjasama dalam kumpulan masing-masing.\n5. Pembentangan atau pameran hasil aktiviti.\n6. Sesi perbincangan dan refleksi bersama.';
  }
}

export function refleksi(aktiviti) {
  const aktivitiLower = aktiviti.toLowerCase();
  
  // Check for hands-on/creative activities
  if (aktivitiLower.includes('membuat') || aktivitiLower.includes('mencipta') || aktivitiLower.includes('menghasilkan')) {
    return 'Semua murid dapat memberikan kerjasama yang baik dalam tugasan yang diberikan. Murid menunjukkan kreativiti dan minat yang tinggi sepanjang aktiviti dijalankan. Tugasan dapat dilaksanakan mengikut tempoh masa yang ditetapkan. Kebanyakan murid berjaya menyiapkan hasil kerja mereka dengan jayanya dan menunjukkan keseronokan dalam proses pembelajaran.';
  }
  
  // Check for sports activities
  else if (aktivitiLower.includes('bola') || aktivitiLower.includes('lari') || aktivitiLower.includes('latihan') || aktivitiLower.includes('permainan')) {
    return 'Aktiviti berjalan dengan lancar dan murid menunjukkan penglibatan yang aktif. Semangat berpasukan dapat dilihat dengan jelas dalam kalangan murid. Murid mematuhi peraturan permainan dan menunjukkan sikap sportmanship yang baik. Aktiviti ini berjaya meningkatkan tahap kecergasan fizikal murid dan memupuk nilai-nilai murni seperti kerjasama dan disiplin.';
  }
  
  // Check for uniform unit activities
  else if (aktivitiLower.includes('kawad') || aktivitiLower.includes('perbarisan') || aktivitiLower.includes('formasi')) {
    return 'Anggota menunjukkan disiplin yang baik dan mematuhi arahan dengan tepat. Ketepatan pergerakan dan kekemasan perbarisan menunjukkan peningkatan berbanding latihan sebelumnya. Semangat berpasukan dan kerjasama dalam kalangan anggota sangat memberangsangkan. Aktiviti ini berjaya membina keyakinan diri dan jati diri yang positif dalam kalangan anggota.';
  }
  
  // Check for presentation activities
  else if (aktivitiLower.includes('persembahan') || aktivitiLower.includes('pembentangan') || aktivitiLower.includes('pidato')) {
    return 'Murid menunjukkan keyakinan diri yang baik semasa menyampaikan persembahan mereka. Kebanyakan murid berjaya menyampaikan isi kandungan dengan jelas dan teratur. Aktiviti ini berjaya membantu murid mengatasi rasa takut untuk berucap di khalayak ramai. Maklum balas daripada rakan-rakan turut membantu murid untuk menambah baik kemahiran komunikasi mereka.';
  }
  
  // Check for art activities
  else if (aktivitiLower.includes('lukis') || aktivitiLower.includes('melukis') || aktivitiLower.includes('mewarna') || aktivitiLower.includes('seni')) {
    return 'Murid sangat teruja dan bersemangat sepanjang aktiviti seni dijalankan. Kreativiti dan imaginasi murid dapat dilihat melalui hasil karya yang pelbagai dan menarik. Aktiviti ini memberi ruang kepada murid untuk mengekspresikan diri dengan bebas. Suasana pembelajaran yang santai namun produktif berjaya mewujudkan pengalaman pembelajaran yang bermakna.';
  }
  
  // Check for experiment/science activities
  else if (aktivitiLower.includes('eksperimen') || aktivitiLower.includes('kajian') || aktivitiLower.includes('penyelidikan')) {
    return 'Murid menunjukkan rasa ingin tahu yang tinggi dan terlibat secara aktif dalam eksperimen. Kerjasama dalam kumpulan berjalan dengan baik dan setiap ahli memainkan peranan masing-masing. Murid dapat memahami konsep sains dengan lebih jelas melalui pengalaman hands-on. Aktiviti ini berjaya menggalakkan pemikiran kritis dan kemahiran menyelesaikan masalah dalam kalangan murid.';
  }
  
  // Generic reflection for other activities
  else {
    return 'Semua murid dapat memberikan kerjasama yang baik dalam tugasan yang diberikan. Aktiviti berjalan dengan lancar dan mencapai objektif yang ditetapkan. Tugasan dapat dilaksanakan mengikut tempoh masa yang ditetapkan. Murid menunjukkan minat dan kesungguhan dalam melaksanakan aktiviti, dan pengalaman ini memberi impak positif terhadap pembelajaran mereka.';
  }
}

export function objektif(aktiviti) {
  const aktivitiLower = aktiviti.toLowerCase();
  
  // Keywords for different types of activities
  const sportKeywords = ['bola', 'lari', 'lompat', 'renang', 'badminton', 'sepak', 'takraw', 'jaring', 'tampar', 'baling'];
  const artKeywords = ['lukis', 'seni', 'tari', 'muzik', 'nyanyian', 'lakon', 'drama', 'teater'];
  const scienceKeywords = ['sains', 'eksperimen', 'roket', 'robot', 'stem', 'teknologi', 'kajian', 'penyelidikan'];
  const leadershipKeywords = ['kepimpinan', 'kawad', 'latihan', 'perkhemahan', 'aktiviti luar'];
  const languageKeywords = ['bahasa', 'pidato', 'bercerita', 'membaca', 'menulis', 'debat', 'syarahan'];
  
  let objectives = [];
  
  // Check for science/STEM activities
  if (scienceKeywords.some(keyword => aktivitiLower.includes(keyword))) {
    objectives = [
      '1. Memupuk minat murid terhadap bidang sains dan teknologi melalui aktiviti hands-on.',
      '2. Meningkatkan kefahaman murid tentang konsep saintifik asas secara praktikal.',
      '3. Membina kemahiran berfikir secara kritis dan kreatif dalam menyelesaikan masalah.',
      '4. Menggalakkan kerjasama berpasukan dalam melaksanakan projek sains.',
      '5. Membangunkan sikap ingin tahu dan sifat penyiasat saintifik dalam kalangan murid.'
    ];
  }
  // Check for sports activities
  else if (sportKeywords.some(keyword => aktivitiLower.includes(keyword))) {
    objectives = [
      '1. Meningkatkan tahap kecergasan fizikal dan kesihatan murid.',
      '2. Memupuk semangat berpasukan dan kerjasama dalam kalangan murid.',
      '3. Membina disiplin diri dan sportmanship yang tinggi.',
      '4. Mengembangkan kemahiran motor dan koordinasi pergerakan.'
    ];
  }
  // Check for arts activities
  else if (artKeywords.some(keyword => aktivitiLower.includes(keyword))) {
    objectives = [
      '1. Memupuk kreativiti dan imaginasi murid dalam bidang seni.',
      '2. Meningkatkan penghayatan terhadap warisan seni dan budaya.',
      '3. Membina keyakinan diri melalui persembahan dan ekspresi seni.',
      '4. Mengembangkan bakat dan kemahiran artistik murid.'
    ];
  }
  // Check for leadership activities
  else if (leadershipKeywords.some(keyword => aktivitiLower.includes(keyword))) {
    objectives = [
      '1. Melatih anggota untuk patuh kepada arahan ketua dan peraturan dengan tepat.',
      '2. Membina kerjasama, toleransi, dan kesepaduan dalam kumpulan.',
      '3. Membina keyakinan dan jati diri melalui pergerakan yang kemas dan berfokus.',
      '4. Memupuk semangat kepimpinan dan tanggungjawab dalam kalangan murid.'
    ];
  }
  // Check for language activities
  else if (languageKeywords.some(keyword => aktivitiLower.includes(keyword))) {
    objectives = [
      '1. Meningkatkan kemahiran komunikasi dan penguasaan bahasa murid.',
      '2. Memupuk keyakinan diri dalam menyampaikan idea secara berkesan.',
      '3. Mengembangkan kemahiran berfikir kritis dan hujah yang logik.',
      '4. Menggalakkan apresiasi terhadap kesusasteraan dan penggunaan bahasa yang betul.'
    ];
  }
  // Generic objectives for other activities
  else {
    objectives = [
      '1. Memupuk minat dan penglibatan aktif murid dalam aktiviti kokurikulum.',
      '2. Mengembangkan kemahiran sosial dan interpersonal dalam kalangan murid.',
      '3. Membina nilai-nilai murni seperti kerjasama, tanggungjawab, dan disiplin.',
      '4. Menyediakan peluang untuk murid meneroka bakat dan potensi diri.'
    ];
  }
  
  return objectives.join('\n');
}
