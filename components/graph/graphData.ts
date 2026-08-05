export const graphData = {
  nodes: [
    {
      id: "lockheed",
      label: "Lockheed Martin",
      type: "company",
      subtitle: "Defense Contractor",
      description:
        "The world's largest defense contractor and prime manufacturer of the F-35 Lightning II.",
      industry: "Aerospace & Defense",
      marketCap: "$110B",
    },

    {
      id: "budget",
      label: "US Defense Budget",
      type: "macro",
      subtitle: "Government Spending",
      description:
        "Annual U.S. government defense expenditure that influences defense contractors' revenues.",
      industry: "Macroeconomic Driver",
    },

    {
      id: "f35",
      label: "F-35 Lightning II",
      type: "product",
      subtitle: "Fighter Aircraft",
      description:
        "A fifth-generation multirole combat aircraft developed primarily by Lockheed Martin.",
      industry: "Defense Product",
    },

    {
      id: "pratt",
      label: "Pratt & Whitney",
      type: "supplier",
      subtitle: "Aircraft Engine Manufacturer",
      description:
        "Manufacturer of the F135 engine powering the F-35 fighter aircraft.",
      industry: "Aerospace Supplier",
    },

    {
      id: "rtx",
      label: "RTX Corporation",
      type: "company",
      subtitle: "Defense & Aerospace",
      description:
        "Parent company of Pratt & Whitney and Collins Aerospace.",
      industry: "Aerospace & Defense",
      marketCap: "$180B",
    },

    {
      id: "northrop",
      label: "Northrop Grumman",
      type: "competitor",
      subtitle: "Defense Contractor",
      description:
        "Major U.S. defense contractor competing with Lockheed Martin across multiple programs.",
      industry: "Aerospace & Defense",
      marketCap: "$75B",
    },
  ],

  edges: [
    {
      source: "budget",
      target: "lockheed",
      label: "funds",
    },

    {
      source: "budget",
      target: "northrop",
      label: "funds",
    },

    {
      source: "lockheed",
      target: "f35",
      label: "manufactures",
    },

    {
      source: "pratt",
      target: "f35",
      label: "powers",
    },

    {
      source: "rtx",
      target: "pratt",
      label: "owns",
    },

    {
      source: "lockheed",
      target: "northrop",
      label: "competes with",
    },
  ],
};