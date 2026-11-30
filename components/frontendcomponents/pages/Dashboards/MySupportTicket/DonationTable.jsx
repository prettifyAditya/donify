import Button from "@/components/frontendcomponents/atoms/Button";

const statusClass = {
  Open: "red",
  Closed: "green",
};

const SupportTicketTable = ({ tickets, onViewReplies }) => {
  return (
    <>
      <div className="main-dashboard support_ticket">
        <div className="dt-wrap">
          <table className="dt">
            <thead>
              <tr>
                <th style={{ color: "#173254",fontWeight: "600" }}>Ticket No</th>
                <th style={{ color: "#173254",fontWeight: "600" }}>Category</th>
                <th style={{ color: "#173254",fontWeight: "600" }}>NGO Cause</th>
                <th style={{ color: "#173254",fontWeight: "600" }}>Date</th>
                <th style={{ color: "#173254",fontWeight: "600" }}>Status</th>
                <th style={{ color: "#173254",fontWeight: "600",textAlign: "center" }}>Action</th>
              </tr>
            </thead>
            <tbody>
              {tickets.map((item, index) => {
                const statusStr =
                  item.ActiveStatus === 1 || item.SupportTicketStatus === 1
                    ? "Closed"
                    : "Open";
                return (
                  <tr key={item.SupportTicketID || index}>
                    <td
                      className="dt-date"
                      style={{
                        fontFamily: "monospace",
                        fontWeight: 700,
                        color: "#f97316",
                      }}
                    >
                      {item.SupportTicketNo || `#${item.SupportTicketID}`}
                    </td>
                    <td className="dt-date">
                      {item.SupportTicketCategory || "-"}
                    </td>
                    <td className="dt-date">
                      {item.NGOFundName ? (
                        <div
                          style={{
                            display: "flex",
                            alignItems: "center",
                            gap: "8px",
                          }}
                        >
                          {item.NGOFundImage && (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={`/assets/images/ngofund/${item.NGOFundImage}`}
                              alt={item.NGOFundName}
                              style={{
                                width: "24px",
                                height: "24px",
                                borderRadius: "4px",
                                objectFit: "cover",
                                flexShrink: 0,
                              }}
                              onError={(e) => {
                                e.currentTarget.style.display = "none";
                              }}
                            />
                          )}
                          <span
                            style={{
                              maxWidth: "180px",
                              overflow: "hidden",
                              textOverflow: "ellipsis",
                              whiteSpace: "nowrap",
                            }}
                            title={item.NGOFundName}
                          >
                            {item.NGOFundName}
                          </span>
                        </div>
                      ) : (
                        "-"
                      )}
                    </td>
                    <td className="dt-date">
                      {item.CreatedOn
                        ? new Date(item.CreatedOn).toLocaleDateString("en-GB", {
                            day: "2-digit",
                            month: "short",
                            year: "numeric",
                          })
                        : item.SupportTicketDate
                          ? new Date(item.SupportTicketDate).toLocaleDateString(
                              "en-GB",
                              {
                                day: "2-digit",
                                month: "short",
                                year: "numeric",
                              },
                            )
                          : "-"}
                    </td>
                    <td>
                      <span
                        className={`dt-amount ${statusClass[statusStr] || ""}`}
                      >
                        {statusStr}
                      </span>
                    </td>
                    <td style={{ textAlign: "center" }}>
                      <button
                        type="button"
                        className="btn dt-btn border"
                        onClick={() => onViewReplies && onViewReplies(item)}
                      >
                        View Details
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
};

export default SupportTicketTable;
