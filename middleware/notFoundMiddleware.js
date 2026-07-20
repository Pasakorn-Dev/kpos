const baseUrl = require('../config/baseUrl');

function notFoundHandler(req, res) {
    const targetUrl = (req.session && req.session.user) ? `${baseUrl}/dashboard` : `${baseUrl}/`;

    res.status(404).send(`
        <!DOCTYPE html>
        <html lang="th">
        <head>
            <meta charset="utf-8">
            <title>404 Not Found</title>
            <meta name="viewport" content="width=device-width, initial-scale=1, shrink-to-fit=no">
            <script src="https://cdn.jsdelivr.net/npm/sweetalert2@11"></script>
            <style>
                body { background-color: #f8f9fc; font-family: 'Kanit', sans-serif; }
            </style>
        </head>
        <body>
            <script>
                Swal.fire({
                    title: 'ไม่พบหน้าเว็บ / กำลังพัฒนา 🚧',
                    text: 'ฟังก์ชันนี้กำลังอยู่ระหว่างการพัฒนา หรือไม่มีหน้านี้ในระบบครับ',
                    icon: 'info',
                    confirmButtonText: 'ตกลง',
                    confirmButtonColor: '#f6c23e',
                    allowOutsideClick: false
                }).then((result) => {
                    if (result.isConfirmed) {
                        window.location.href = '${targetUrl}';
                    }
                });
            </script>
        </body>
        </html>
    `);
}

module.exports = notFoundHandler;
