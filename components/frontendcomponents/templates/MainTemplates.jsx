import Header from "../organisms/Header"
import Footer from "../organisms/Footer"
import { ReduxProvider } from "@/store/ReduxProvider";

const MainTemplates = ({ children }) => {
    return (
        <>
            <ReduxProvider>
                <Header />
                {children}
                <Footer />
            </ReduxProvider>
        </>
    )
}

export default MainTemplates