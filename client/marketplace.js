let web3;
let contract;
let userAccount;

const contractAddress = "0x8267974D87D31033989E6378037C77032Eea5B1D"; // You'll get this after deployment

const contractABI = [
    {
        "inputs": [
            {
                "internalType": "string",
                "name": "title",
                "type": "string"
            },
            {
                "internalType": "string",
                "name": "description",
                "type": "string"
            },
            {
                "internalType": "uint256",
                "name": "price",
                "type": "uint256"
            }
        ],
        "name": "listItem",
        "outputs": [
            {
                "internalType": "uint256",
                "name": "",
                "type": "uint256"
            }
        ],
        "stateMutability": "nonpayable",
        "type": "function"
    },
    {
        "inputs": [
            {
                "internalType": "uint256",
                "name": "itemId",
                "type": "uint256"
            }
        ],
        "name": "purchaseItem",
        "outputs": [],
        "stateMutability": "payable",
        "type": "function"
    },
    {
        "inputs": [
            {
                "internalType": "uint256",
                "name": "itemId",
                "type": "uint256"
            }
        ],
        "name": "getItem",
        "outputs": [
            {
                "components": [
                    {
                        "internalType": "uint256",
                        "name": "id",
                        "type": "uint256"
                    },
                    {
                        "internalType": "address payable",
                        "name": "seller",
                        "type": "address"
                    },
                    {
                        "internalType": "string",
                        "name": "title",
                        "type": "string"
                    },
                    {
                        "internalType": "string",
                        "name": "description",
                        "type": "string"
                    },
                    {
                        "internalType": "uint256",
                        "name": "price",
                        "type": "uint256"
                    },
                    {
                        "internalType": "bool",
                        "name": "isActive",
                        "type": "bool"
                    }
                ],
                "internalType": "struct LocalMarketplace.Item",
                "name": "",
                "type": "tuple"
            }
        ],
        "stateMutability": "view",
        "type": "function"
    }
];

async function connectWallet() {
    if (typeof window.ethereum !== 'undefined') {
        try {
            await window.ethereum.request({ method: 'eth_requestAccounts' });
            web3 = new Web3(window.ethereum);
            
            const accounts = await web3.eth.getAccounts();
            userAccount = accounts[0];
            
            contract = new web3.eth.Contract(contractABI, contractAddress);
            
            document.getElementById('walletAddress').innerText = `Connected: ${userAccount}`;
            
            loadItems();
        } catch (error) {
            console.error("Error connecting wallet:", error);
        }
    } else {
        alert('Please install MetaMask!');
    }
}

async function listItem() {
    const title = document.getElementById('itemTitle').value;
    const description = document.getElementById('itemDescription').value;
    const priceEth = document.getElementById('itemPrice').value;
    const priceWei = web3.utils.toWei(priceEth, 'ether');
    
    try {
        await contract.methods.listItem(title, description, priceWei)
            .send({ from: userAccount });
        alert('Item listed successfully!');
        loadItems();
    } catch (error) {
        console.error("Error listing item:", error);
        alert('Error listing item');
    }
}

async function purchaseItem(itemId, priceWei) {
    try {
        await contract.methods.purchaseItem(itemId)
            .send({ from: userAccount, value: priceWei });
        alert('Item purchased successfully!');
        loadItems();
    } catch (error) {
        console.error("Error purchasing item:", error);
        alert('Error purchasing item');
    }
}

async function loadItems() {
    const itemsList = document.getElementById('itemsList');
    itemsList.innerHTML = '';
    
    // For demonstration, we'll load the first 10 items
    for (let i = 1; i <= 10; i++) {
        try {
            const item = await contract.methods.getItem(i).call();
            if (item.isActive) {
                const priceEth = web3.utils.fromWei(item.price, 'ether');
                const itemElement = document.createElement('div');
                itemElement.className = 'item-card';
                itemElement.innerHTML = `
                    <h3>${item.title}</h3>
                    <p>${item.description}</p>
                    <p>Price: ${priceEth} ETH</p>
                    <p>Seller: ${item.seller}</p>
                    <button onclick="purchaseItem(${item.id}, '${item.price}')">Purchase</button>
                `;
                itemsList.appendChild(itemElement);
            }
        } catch (error) {
            break;
        }
    }
}