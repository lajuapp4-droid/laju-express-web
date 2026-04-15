// MASUKKIN URL GAS LU DI ANTARA TANDA KUTIP DI BAWAH INI!
const GAS_URL = "https://script.google.com/macros/s/AKfycbzJXt7pVxARcaF6yldk1JeAg-QcHGDhGgb-vW03ghu47BW34NlCUQZpmJarXFPqRafTcA/exec"; 

let currentUser = null, currentRole = null, totalBiaya = 0;

function showView(id) {
    document.querySelectorAll('main > section').forEach(el => el.classList.add('hide'));
    document.getElementById(id).classList.remove('hide');
}

async function handleLogin(e) {
    e.preventDefault();
    const btn = document.getElementById('btn-submit-login'); 
    const u = document.getElementById('user').value;
    const p = document.getElementById('pass').value;
    
    btn.innerHTML = "Memproses...";
    try {
        const res = await fetch(GAS_URL, { method:'POST', body: JSON.stringify({action:'login', username:u, password:p}) });
        const data = await res.json();
        if(data.status === 'success') {
            currentUser = data.nama; currentRole = data.role;
            document.getElementById('btn-login').classList.add('hide'); 
            document.getElementById('btn-logout').classList.remove('hide');
            
            if(data.role === 'admin') { 
                document.getElementById('admin-name').innerText = data.nama; 
                showView('view-admin'); 
            } else if(data.role === 'kurir') { 
                document.getElementById('kurir-name').innerText = data.nama; 
                showView('view-kurir'); 
            } else { 
                showView('view-public'); alert("Customer login sukses!"); 
            }
        } else {
            alert(data.message);
        }
    } catch(e) { 
        alert("Error koneksi! Cek Deploy URL GAS lu."); 
    }
    btn.innerHTML = "Masuk";
}

function handleLogout() {
    fetch(GAS_URL, {method:'POST', body: JSON.stringify({action:'logout', username:currentUser})});
    currentUser=null; currentRole=null;
    document.getElementById('btn-login').classList.remove('hide'); 
    document.getElementById('btn-logout').classList.add('hide');
    showView('view-public');
}

function compressImg(event) {
    const file = event.target.files[0]; if(!file) return;
    document.getElementById('foto-status').innerText = "Mengkompres...";
    const reader = new FileReader(); reader.readAsDataURL(file);
    reader.onload = function(e) {
        const img = new Image(); img.src = e.target.result;
        img.onload = function() {
            const canvas = document.createElement('canvas'); const scale = 600 / img.width;
            canvas.width = 600; canvas.height = img.height * scale;
            canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
            document.getElementById('r-foto64').value = canvas.toDataURL('image/jpeg', 0.6);
            document.getElementById('foto-status').innerText = "✅ Foto Siap!";
        }
    }
}

function hitungOngkir() {
    const base = parseFloat(document.getElementById('r-zona').value) || 0;
    let berat = parseFloat(document.getElementById('r-berat').value) || 1;
    const layanan = document.getElementById('r-layanan').value;
    const kat = document.getElementById('r-kategori').value;
    
    let mul = layanan === 'Instant' ? 2 : 1;
    totalBiaya = base * berat * mul;
    if(kat === 'Elektronik') totalBiaya += 10000;
    
    document.getElementById('ongkir-display').innerText = `Rp ${totalBiaya.toLocaleString('id-ID')}`;
}

async function submitResi(e) {
    e.preventDefault();
    if(!document.getElementById('r-foto64').value) return alert("Foto wajib!");
    const btn = document.getElementById('btn-proses-resi'); 
    btn.innerHTML = "Menyimpan..."; btn.disabled = true;
    const resi = "LAJU-" + Math.floor(10000 + Math.random() * 90000);
    
    const payload = {
        action:'buat_resi', resi:resi, 
        pengirim:document.getElementById('r-pengirim').value,
        penerima:document.getElementById('r-penerima').value, 
        alamat:"Alamat Lengkap", layanan:document.getElementById('r-layanan').value,
        berat:document.getElementById('r-berat').value, pembayaran:"Prepaid", 
        total:totalBiaya, admin:currentUser, fotoBase64:document.getElementById('r-foto64').value
    };

    try {
        await fetch(GAS_URL, {method:'POST', body:JSON.stringify(payload)});
        document.getElementById('p-penerima').innerText = payload.penerima; 
        document.getElementById('p-layanan').innerText = payload.layanan;
        JsBarcode("#barcode", resi, {format:"CODE128", width:2, height:40, displayValue:true});
        window.print(); 
        document.getElementById('form-resi').reset(); 
        showView('view-admin');
    } catch(e) { 
        alert("Gagal Simpan!"); 
    }
    btn.innerHTML = "Proses Resi"; btn.disabled = false;
}

async function prosesScan() {
    const resi = document.getElementById('scan-input').value.toUpperCase(); if(!resi) return;
    const fb = document.getElementById('scan-feedback'); fb.classList.remove('hide'); fb.innerText = "Processing...";
    const stat = currentRole === 'kurir' ? 'DELIVERED' : 'ON TRANSIT';
    try {
        const res = await fetch(GAS_URL, {method:'POST', body:JSON.stringify({action:'update_status', resi:resi, lokasi:currentUser, status:stat})});
        const data = await res.json();
        fb.innerText = data.status === 'success' ? `✅ Resi diupdate: ${stat}` : `❌ ${data.message}`;
    } catch(e) { fb.innerText = "❌ Gagal Koneksi!"; }
}

async function trackPackage() {
    const resi = document.getElementById('track-input').value.toUpperCase(); if(!resi) return;
    const div = document.getElementById('track-result'); div.classList.remove('hide'); div.innerHTML = 'Loading...';
    try {
        const res = await fetch(GAS_URL, {method:'POST', body:JSON.stringify({action:'lacak', resi:resi})});
        const data = await res.json();
        if(data.history && data.history.length > 0) {
            div.innerHTML = data.history.map(t => `<div class="border-b py-2"><b>${t.status}</b> - ${t.lokasi}<br><span class="text-xs text-gray-500">${t.waktu}</span></div>`).join('');
        } else div.innerHTML = '❌ Resi tidak ditemukan!';
    } catch(e) { div.innerHTML = '❌ Gagal koneksi!'; }
}