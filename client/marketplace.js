let web3;
let contract;
let userAccount;

const contractAddress = "0x65780A115A41B0CeaD7a6d4A6d436cE50e61BDe7";

const contractABI = [
  {
    inputs: [
      {
        internalType: "string",
        name: "title",
        type: "string",
      },
      {
        internalType: "string",
        name: "description",
        type: "string",
      },
      {
        internalType: "uint256",
        name: "price",
        type: "uint256",
      },
    ],
    name: "listItem",
    outputs: [
      {
        internalType: "uint256",
        name: "",
        type: "uint256",
      },
    ],
    stateMutability: "nonpayable",
    type: "function",
  },
  {
    inputs: [
      {
        internalType: "uint256",
        name: "itemId",
        type: "uint256",
      },
    ],
    name: "purchaseItem",
    outputs: [],
    stateMutability: "payable",
    type: "function",
  },
  {
    inputs: [
      {
        internalType: "uint256",
        name: "itemId",
        type: "uint256",
      },
    ],
    name: "getItem",
    outputs: [
      {
        components: [
          {
            internalType: "uint256",
            name: "id",
            type: "uint256",
          },
          {
            internalType: "address payable",
            name: "seller",
            type: "address",
          },
          {
            internalType: "string",
            name: "title",
            type: "string",
          },
          {
            internalType: "string",
            name: "description",
            type: "string",
          },
          {
            internalType: "uint256",
            name: "price",
            type: "uint256",
          },
          {
            internalType: "bool",
            name: "isActive",
            type: "bool",
          },
        ],
        internalType: "struct LocalMarketplace.Item",
        name: "",
        type: "tuple",
      },
    ],
    stateMutability: "view",
    type: "function",
  },
];

async function connectWallet() {
  if (typeof window.ethereum !== "undefined") {
    try {
      await window.ethereum.request({ method: "eth_requestAccounts" });
      web3 = new Web3(window.ethereum);

      const accounts = await web3.eth.getAccounts();
      userAccount = accounts[0];

      contract = new web3.eth.Contract(contractABI, contractAddress);

      document.getElementById(
        "connectButton"
      ).innerText = `Connected: ${userAccount}`;

      loadItems();
    } catch (error) {
      console.error("Error connecting wallet:", error);
    }
  } else {
    alert("Please install MetaMask!");
  }
}

function DoSomething(event) {
  event.preventDefault();
  listItem();
}

async function listItem() {
  const title = document.getElementById("itemTitle").value;
  const description = document.getElementById("itemDescription").value;
  const priceEth = document.getElementById("itemPrice").value;
  const priceWei = web3.utils.toWei(priceEth, "ether");

  try {
    await contract.methods
      .listItem(title, description, priceWei)
      .send({ from: userAccount });
    alert("Item listed successfully!");
    loadItems();
  } catch (error) {
    console.error("Error listing item:", error);
    alert("Error listing item");
  }
}

async function purchaseItem(itemId, priceWei) {
  try {
    // Verify item exists and is available
    const item = await contract.methods.getItem(itemId).call();
    console.log("Item to purchase:", item);

    if (!item.isActive) {
      throw new Error("Item is not available");
    }

    // Verify price matches
    if (item.price.toString() !== priceWei.toString()) {
      throw new Error("Price mismatch");
    }

    // Verify user has enough balance
    const balance = await web3.eth.getBalance(userAccount);
    if (BigInt(balance) < BigInt(priceWei)) {
      throw new Error("Insufficient balance");
    }

    console.log("Sending purchase transaction...");
    console.log("From:", userAccount);
    console.log("Value:", priceWei);

    const gasEstimate = await contract.methods
      .purchaseItem(itemId)
      .estimateGas({ from: userAccount, value: priceWei });

    const result = await contract.methods.purchaseItem(itemId).send({
      from: userAccount,
      value: priceWei,
      gas: Math.floor(gasEstimate * 1.2), // Add 20% buffer
    });

    console.log("Purchase successful:", result);
    alert("Item purchased successfully!");
    loadItems();
  } catch (error) {
    console.error("Purchase error details:", error);
    alert(`Purchase failed: ${error.message}`);
  }
}

async function loadItems() {
  const myItemsList = document.getElementById("myItemsList");
  const othersItemsList = document.getElementById("othersItemsList");
  myItemsList.innerHTML = "";
  othersItemsList.innerHTML = "";

  // For demonstration, we'll load the first 10 items
  for (let i = 1; i <= 10; i++) {
    try {
      const item = await contract.methods.getItem(i).call();
      if (item.isActive) {
        const priceEth = web3.utils.fromWei(item.price, "ether");
        const itemElement = document.createElement("div");
        itemElement.className = "item-card";
        itemElement.innerHTML = `
          <h3>${item.title}</h3>
          <p>${item.description}</p>
          <p>Price: ${priceEth} ETH</p>
          <p>Seller: ${item.seller}</p>
          ${
            item.seller.toLowerCase() !== userAccount.toLowerCase()
              ? `<button onclick="purchaseItem(${item.id}, '${item.price}')">Purchase</button>`
              : '<span class="owner-badge">Your Item</span>'
          }
        `;

        // Separate items based on ownership
        if (item.seller.toLowerCase() === userAccount.toLowerCase()) {
          myItemsList.appendChild(itemElement);
        } else {
          othersItemsList.appendChild(itemElement);
        }
      }
    } catch (error) {
      break;
    }
  }
}
