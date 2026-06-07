
async function test() {
  try {
    console.log('Fetching products...');
    const res = await fetch('http://localhost:5000/api/products?limit=8');
    console.log('Products status:', res.status);
    if (res.ok) {
        const data = await res.json();
        console.log('Products data:', JSON.stringify(data).substring(0, 100));
    } else {
        console.log('Products text:', await res.text());
    }
  } catch (error) {
    console.error('Products error:', error.message);
  }

  try {
    console.log('Fetching rooms...');
    const res = await fetch('https://campuscart-backend-34qc.onrender.com/api/rooms?page=1&limit=8');
    console.log('Rooms status:', res.status);
    if (res.ok) {
        const data = await res.json();
        console.log('Rooms data:', JSON.stringify(data).substring(0, 100));
    } else {
        console.log('Rooms text:', await res.text());
    }
  } catch (error) {
    console.error('Rooms error:', error.message);
  }
}

test();
