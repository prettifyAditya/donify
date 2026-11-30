import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";

const apiUrl = process.env.NEXT_PUBLIC_API_URL;
const username = process.env.NEXT_PUBLIC_BASIC_AUTH_USER;
const password = process.env.NEXT_PUBLIC_BASIC_AUTH_PASS;
const authHeader = "Basic " + btoa(`${username}:${password}`);

export const requirementAPISlice = createApi({
    reducerPath: "requirementApi",
    baseQuery: fetchBaseQuery({
        baseUrl: apiUrl,
        prepareHeaders: (headers) => {
            if (authHeader) {
                headers.set("Authorization", authHeader);
            }
            return headers;
        },
    }),
    tagTypes: ["Requirement"],
    endpoints: (builder) => ({
        getAllRequirementFilter: builder.query({
            query: () => ({
                url: "/Requirement/GetAllRequirementFilter",
            }),
            providesTags: [{ type: "Requirement", id: "LIST" }],
        }),

        getAllRequirementList: builder.query({
            query: ({ pageSize = 25, pageIndex = 1, whereCondition = "", updatedBy = "" } = {}) => ({
                url: "/Requirement/GetAllRequirementList",
                params: { pageSize, pageIndex, whereCondition, updatedBy }
            }),
            providesTags: (result) =>
                result?.data
                    ? [
                        ...result.data.map(({ RequirementID }) => ({ type: "Requirement", id: RequirementID })),
                        { type: "Requirement", id: "LIST" },
                    ]
                    : [{ type: "Requirement", id: "LIST" }],
        }),

        updateRequirementStatus: builder.mutation({
            query: (body) => ({
                url: "/Requirement/UpdateRequirementStatus",
                method: "PATCH",
                body,
                responseHandler: (response) => response.text(),
            }),
            transformResponse: (response) => {
                try {
                    const parsed = JSON.parse(response);
                    return parsed;
                } catch (e) {
                    return { success: true, message: response || "Requirement status updated successfully." };
                }
            },
            invalidatesTags: [{ type: "Requirement", id: "LIST" }],
        }),

        updateRequirement: builder.mutation({
            query: (body) => ({
                url: "/Requirement/UpdateRequirement",
                method: "POST",
                body,
                responseHandler: (r) => r.text(),
            }),
            transformResponse: (r) => {
                try { return JSON.parse(r); } catch { return { success: true, message: r }; }
            },
            invalidatesTags: (result, error, { requirementID }) => [
                { type: "Requirement", id: "LIST" },
                { type: "Requirement", id: requirementID },
            ],
        }),

        submitRequirement: builder.mutation({
            query: (body) => ({
                url: "/Requirement/SubmitRequirement",
                method: "POST",
                body,
                responseHandler: (r) => r.text(),
            }),
            transformResponse: (r) => {
                try { return JSON.parse(r); } catch { return { success: true, message: r }; }
            },
            invalidatesTags: [{ type: "Requirement", id: "LIST" }],
        }),
    }),
});

export const {
    useGetAllRequirementFilterQuery,
    useGetAllRequirementListQuery,
    useUpdateRequirementStatusMutation,
    useUpdateRequirementMutation,
    useSubmitRequirementMutation,
} = requirementAPISlice;