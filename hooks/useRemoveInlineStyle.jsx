import DOMPurify from "dompurify";

const useRemoveInlineStyle = (html) => {

    const cleanHTML = DOMPurify.sanitize(html, {
        FORBID_ATTR: ["style"],
    });

    return cleanHTML;
}

export default useRemoveInlineStyle