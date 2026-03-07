"use client"; // because it uses React state

import {
    ApplicationContext,
    PagesContext,
    UserInfo,
} from "@sitecore-marketplace-sdk/client";
import { createContext, useContext } from "react";

export type ExtendedUserInfo = UserInfo & {
    given_name: string;
    family_name: string;
    sc_sys_id: string;
};

type SitecoreContextType = {
    appContext?: ApplicationContext;
    pagesContext?: PagesContext;
    userInfo?: ExtendedUserInfo;
};

export const SitecoreContext = createContext<SitecoreContextType | undefined>(
    undefined
);

export const useSitecoreContext = () => {
    const context = useContext(SitecoreContext);
    if (!context) {
        throw new Error("useAppContext must be used within AppProvider");
    }
    return context;
};
