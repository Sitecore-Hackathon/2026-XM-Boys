"use client";

import { useSitecoreContext } from "@/context/SitecoreContext";
import { useMarketplaceClient } from "@/hooks/useMarketplaceClient";
import { MetadataFields, reviewSeoScore } from "@/lib/seoScoreAnalyzer";
import { useEffect } from "react";

const SeoAnalyzer = () => {
    const { client } = useMarketplaceClient();
    const sitecoreContext = useSitecoreContext();
    console.log("sitecoreContext", sitecoreContext.pagesContext);

    useEffect(() => {
        if (client) {
            const sitecoreContextId = sitecoreContext.appContext
                ?.resourceAccess?.[0]?.context.preview as string;
            client
                .mutate("xmc.preview.graphql", {
                    params: {
                        query: {
                            sitecoreContextId,
                        },
                        body: {
                            variables: {
                                language:
                                    sitecoreContext.pagesContext?.pageInfo
                                        ?.language,
                                path: sitecoreContext.pagesContext?.pageInfo
                                    ?.id,
                            },
                            query: `
                  query GetItem($language: String!, $path: String!) {
                    item(path: $path, language:$language) {
                      metaTitle: field(name: "metadataTitle") {
                        value
                      }
                      metaDescription: field(name: "metadataDescription") {
                        value
                      }
                      metaKeywords: field(name: "metadataKeywords") {
                        value
                      }
                      ogTitle: field(name: "ogTitle") {
                        value
                      }
                      ogDescription: field(name: "ogDescription") {
                        value
                      }
                      ogImage: field(name: "ogImage") {
                        value
                      }
                    }
                  }
                `,
                        },
                    },
                })
                .then((data) => {
                    const metadataFields = data.data?.data
                        ?.item as unknown as MetadataFields;
                    const seoReview = reviewSeoScore(metadataFields);

                    console.log("xmc.preview.graphql", metadataFields);
                    console.log("seo.review", seoReview);
                });
        }
    }, [client]);
    return (
        <div>
            <h1>Seo Analyzer</h1>
            <p>{sitecoreContext.pagesContext?.pageInfo?.displayName}</p>
        </div>
    );
};

export default SeoAnalyzer;
