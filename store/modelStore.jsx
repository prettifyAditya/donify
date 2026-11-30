import { create } from 'zustand';

export const useModalStore = create((set) => {
    const closeAll = () =>
        set({
            isHamOpen: false,
            isEnquireOpen: false,
            isVideoOpen: false,
            isLoginOpen: false,
            isSignUpOpen: false,
            isEmbroideryOpen: false,
            isEmbroideryGuideOpen: false,
            isAddressOpen: false,
            isPassChangeOpen: false,
            isFilterOpen: false,
            isEnrollNGOOpen: false,
            isTestimonialMessageOpen: false,
            isSwitchProfileOpen: false
        });

    return {
        isHamOpen: false,
        isEnquireOpen: false,
        isVideoOpen: false,
        isLoginOpen: false,
        isSignUpOpen: false,
        isEmbroideryOpen: false,
        isEmbroideryGuideOpen: false,
        isAddressOpen: false,
        isPassChangeOpen: false,
        isFilterOpen: false,
        isEnrollNGOOpen: false,
        isTestimonialMessageOpen: false,
        isSwitchProfileOpen: false,

        enquireType: "General Enquiry",
        enquireTitle: "Enquire Now",

        openHam: () => {
            closeAll();
            set({ isHamOpen: true });
        },
        closeHam: () => set({ isHamOpen: false }),

        openEnquire: (type = "General Enquiry", title = "Enquire Now") => {
            closeAll();
            set({ isEnquireOpen: true, enquireType: type, enquireTitle: title });
        },
        closeEnquire: () => set({ isEnquireOpen: false }),

        openVideo: () => {
            closeAll();
            set({ isVideoOpen: true });
        },
        closeVideo: () => set({ isVideoOpen: false }),

        openLogin: () => {
            closeAll();
            set({ isLoginOpen: true });
        },
        closeLogin: () => set({ isLoginOpen: false }),

        openSignUp: () => {
            closeAll();
            set({ isSignUpOpen: true });
        },
        closeSignUp: () => set({ isSignUpOpen: false }),

        openEmbroidery: () => {
            closeAll();
            set({ isEmbroideryOpen: true });
        },
        closeEmbroidery: () => set({ isEmbroideryOpen: false }),

        openEmbroideryGuide: () => {
            set({ isEmbroideryGuideOpen: true });
        },
        closeEmbroideryGuide: () => set({ isEmbroideryGuideOpen: false }),

        openAddress: () => {
            closeAll();
            set({ isAddressOpen: true });
        },
        closeAddress: () => set({ isAddressOpen: false }),

        openPassChange: () => {
            closeAll();
            set({ isPassChangeOpen: true });
        },
        closePassChange: () => set({ isPassChangeOpen: false }),

        openFilter: () => {
            closeAll();
            set({ isFilterOpen: true });
        },
        closeFilter: () => set({ isFilterOpen: false }),

        openEnrollNGO: () => {
            closeAll();
            set({ isEnrollNGOOpen: true });
        },
        closeEnrollNGO: () => set({ isEnrollNGOOpen: false }),

        openTestimonialMessage: () => {
            closeAll();
            set({ isTestimonialMessageOpen: true });
        },
        closeTestimonialMessage: () => set({ isTestimonialMessageOpen: false }),

        openSwitchProfile: () => {
            closeAll();
            set({ isSwitchProfileOpen: true });
        },
        closeSwitchProfile: () => set({ isSwitchProfileOpen: false }),

        closeAll,
    };
});