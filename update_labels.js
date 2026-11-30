const fs = require('fs');
const files = [
    'components/frontendcomponents/pages/DonateNowPage/test.jsx',
    'components/frontendcomponents/pages/DonateNowPage/index.jsx',
    'components/frontendcomponents/pages/Dashboards/Profile/index.jsx',
    'components/frontendcomponents/pages/ContactUs/FormSec.jsx',
    'components/frontendcomponents/organisms/Modal/LoginPop.jsx',
    'components/frontendcomponents/organisms/Modal/TestimonialMessagePop.jsx',
    'components/frontendcomponents/organisms/Modal/EnrollNGOPop.jsx'
];
let changed = 0;
files.forEach(file => {
    const filePath = 'd:/KESHAV SHARMA/ALL PROJECTS/donify-prod-ubuntu/' + file;
    if(fs.existsSync(filePath)) {
        let content = fs.readFileSync(filePath, 'utf8');
        const newContent = content.replace(/(<label[^>]*>[^<]*?)\*(<\/label>)/g, '$1<span className="c-primary">*</span>$2');
        if (content !== newContent) {
            fs.writeFileSync(filePath, newContent);
            console.log('Updated ' + file);
            changed++;
        }
    }
});
console.log('Total files changed: ' + changed);
