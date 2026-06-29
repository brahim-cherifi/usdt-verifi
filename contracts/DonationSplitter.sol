// SPDX-License-Identifier: MIT
pragma solidity ^0.8.0;

interface ITRC20 {
    function transferFrom(address sender, address recipient, uint256 amount) external returns (bool);
    function transfer(address recipient, uint256 amount) external returns (bool);
    function balanceOf(address account) external view returns (uint256);
    function allowance(address owner, address spender) external view returns (uint256);
}

contract DonationSplitter {
    // USDT TRC20 contract address on TRON mainnet
    address public constant USDT = address(0xa614f803B6FD780986A42c78Ec9c7f77e6DeD13C); // TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t

    // Donation amount: 1 USDT (6 decimals)
    uint256 public constant DONATION_AMOUNT = 1_000_000; // 1 USDT

    // Amount sent to each charity: 0.1 USDT (6 decimals)
    uint256 public constant CHARITY_SHARE = 100_000; // 0.1 USDT

    address public owner;

    // 10 charity addresses - UPDATE THESE WITH REAL CHARITY ADDRESSES
    address[10] public charities = [
        address(0x1111111111111111111111111111111111111111), // Charity 1
        address(0x2222222222222222222222222222222222222222), // Charity 2
        address(0x3333333333333333333333333333333333333333), // Charity 3
        address(0x4444444444444444444444444444444444444444), // Charity 4
        address(0x5555555555555555555555555555555555555555), // Charity 5
        address(0x6666666666666666666666666666666666666666), // Charity 6
        address(0x7777777777777777777777777777777777777777), // Charity 7
        address(0x8888888888888888888888888888888888888888), // Charity 8
        address(0x9999999999999999999999999999999999999999), // Charity 9
        address(0xAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA)  // Charity 10
    ];

    event DonationReceived(address indexed donor, uint256 amount);
    event CharityPaid(address indexed charity, uint256 amount);

    modifier onlyOwner() {
        require(msg.sender == owner, "Not owner");
        _;
    }

    constructor() {
        owner = msg.sender;
    }

    /**
     * @notice Donate 1 USDT which gets split to 10 charities (0.1 USDT each)
     * @dev Caller must have approved this contract to spend 1 USDT before calling
     */
    function donate() external {
        ITRC20 usdt = ITRC20(USDT);

        // Transfer 1 USDT from donor to this contract
        require(
            usdt.transferFrom(msg.sender, address(this), DONATION_AMOUNT),
            "Transfer failed. Did you approve 1 USDT?"
        );

        emit DonationReceived(msg.sender, DONATION_AMOUNT);

        // Distribute 0.1 USDT to each charity
        for (uint256 i = 0; i < 10; i++) {
            require(
                usdt.transfer(charities[i], CHARITY_SHARE),
                "Charity transfer failed"
            );
            emit CharityPaid(charities[i], CHARITY_SHARE);
        }
    }

    /**
     * @notice Update a charity address (owner only)
     */
    function updateCharity(uint256 index, address newCharity) external onlyOwner {
        require(index < 10, "Invalid index");
        require(newCharity != address(0), "Zero address");
        charities[index] = newCharity;
    }

    /**
     * @notice Withdraw any stuck tokens (owner only, emergency)
     */
    function emergencyWithdraw(address token) external onlyOwner {
        uint256 balance = ITRC20(token).balanceOf(address(this));
        if (balance > 0) {
            ITRC20(token).transfer(owner, balance);
        }
    }
}
